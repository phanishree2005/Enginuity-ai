"""Documents API – Upload, Process, Manage PDFs"""
import os
import uuid
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.document import Document, DocumentChunk
from app.services.rag_service import rag_service

router = APIRouter()


async def process_document_background(document_id: int, file_path: str):
    """Background task: extract PDF → chunk → embed → FAISS store."""
    from app.core.database import AsyncSessionLocal
    from langchain_core.documents import Document as LCDocument

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Document).where(Document.id == document_id))
        doc = result.scalar_one_or_none()
        if not doc:
            return

        try:
            # 1. Extract PDF text page-by-page
            pdf_data = rag_service.extract_pdf_text(file_path)
            full_text = pdf_data["full_text"]

            # 2. Detect subject
            subject = rag_service.detect_subject(full_text)
            doc.detected_subject = subject
            doc.page_count = pdf_data["page_count"]

            # 3. Summarize (requires OpenAI key – skip gracefully if not set)
            if settings.OPENAI_API_KEY and not settings.OPENAI_API_KEY.startswith("sk-your"):
                try:
                    summary_data = await rag_service.summarize_document(full_text, subject)
                    doc.summary = summary_data.get("summary", "")
                    doc.key_topics = summary_data.get("key_topics", [])
                except Exception:
                    doc.summary = f"Document about {subject}"
                    doc.key_topics = [subject]
            else:
                doc.summary = f"Document about {subject} – add OpenAI key for AI summaries."
                doc.key_topics = [subject]

            # 4. Chunk document
            all_lc_chunks = []
            chunk_records = []
            chunk_idx = 0

            for page in pdf_data["pages"]:
                if not page["text"].strip():
                    continue
                page_chunks = rag_service.chunk_document(
                    page["text"],
                    {"page_number": page["page_number"], "document_id": document_id}
                )
                for chunk in page_chunks:
                    has_code = bool(page.get("code_blocks"))
                    chunk_records.append(DocumentChunk(
                        document_id=document_id,
                        chunk_index=chunk_idx,
                        content=chunk.page_content,
                        page_number=page["page_number"],
                        has_code=has_code,
                        metadata_json=chunk.metadata,
                    ))
                    all_lc_chunks.append(chunk)
                    chunk_idx += 1

            if chunk_records:
                db.add_all(chunk_records)
                await db.flush()

            # 5. Build vector store (only if OpenAI key is set)
            if settings.OPENAI_API_KEY and not settings.OPENAI_API_KEY.startswith("sk-your") and all_lc_chunks:
                try:
                    await rag_service.build_vector_store(document_id, all_lc_chunks)
                    doc.vector_store_id = str(document_id)
                except Exception as e:
                    print(f"[WARN] Vector store build failed: {e}")

            doc.is_processed = True
            await db.commit()
            print(f"[INFO] Document {document_id} processed: {chunk_idx} chunks, subject={subject}")

        except Exception as e:
            print(f"[ERROR] Processing document {document_id}: {e}")
            doc.is_processed = False
            await db.commit()


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    # Create user-specific upload directory
    user_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_dir, exist_ok=True)

    # Save file with UUID name
    file_id = str(uuid.uuid4())
    file_path = os.path.join(user_dir, f"{file_id}.pdf")

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    # Create DB record
    doc = Document(
        user_id=current_user.id,
        title=file.filename.replace(".pdf", ""),
        filename=file.filename,
        file_path=file_path,
        file_size=len(content),
        is_processed=False,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    # Process in background
    background_tasks.add_task(process_document_background, doc.id, file_path)

    return {
        "id": doc.id,
        "title": doc.title,
        "filename": doc.filename,
        "is_processed": False,
        "message": "Upload successful – processing in background",
    }


@router.get("/")
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document)
        .where(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
    )
    docs = result.scalars().all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "filename": d.filename,
            "page_count": d.page_count,
            "detected_subject": d.detected_subject,
            "is_processed": d.is_processed,
            "summary": d.summary,
            "key_topics": d.key_topics or [],
            "file_size": d.file_size,
            "created_at": d.created_at,
        }
        for d in docs
    ]


@router.get("/{doc_id}")
async def get_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "id": doc.id,
        "title": doc.title,
        "filename": doc.filename,
        "page_count": doc.page_count,
        "detected_subject": doc.detected_subject,
        "is_processed": doc.is_processed,
        "summary": doc.summary,
        "key_topics": doc.key_topics or [],
        "file_size": doc.file_size,
        "created_at": doc.created_at,
    }


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.file_path and os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    await db.delete(doc)
    await db.commit()
    return {"message": "Document deleted"}


@router.post("/{doc_id}/explain-page")
async def explain_page(
    doc_id: int,
    body: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Explain a specific page using AI."""
    page_num = body.get("page_number", 1)
    mode = body.get("mode", "general")
    language = body.get("language", "en")

    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if not doc.is_processed:
        raise HTTPException(status_code=400, detail="Document still processing")

    chunks_result = await db.execute(
        select(DocumentChunk).where(
            DocumentChunk.document_id == doc_id,
            DocumentChunk.page_number == page_num,
        )
    )
    chunks = chunks_result.scalars().all()
    if not chunks:
        raise HTTPException(status_code=404, detail="No content for this page")

    context = "\n".join([c.content for c in chunks])
    answer_data = await rag_service.generate_answer(
        query=f"Explain page {page_num} of this document in detail",
        context_chunks=[{"content": context, "metadata": {"page_number": page_num}, "relevance_score": 1.0}],
        chat_history=[],
        mode=mode,
        language=language,
        subject=doc.detected_subject,
    )
    return {"page_number": page_num, "explanation": answer_data["answer"]}
