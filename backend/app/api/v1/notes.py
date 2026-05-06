"""Notes API"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentChunk, Note
from app.services.rag_service import rag_service

router = APIRouter()

class GenerateNotesRequest(BaseModel):
    document_id: int
    note_type: str = "bullet"  # bullet, detailed, mindmap, revision
    page_range: Optional[list] = None

class SaveNoteRequest(BaseModel):
    document_id: Optional[int] = None
    title: str
    content: str
    note_type: str = "bullet"
    tags: list = []


@router.post("/generate")
async def generate_notes(
    body: GenerateNotesRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == body.document_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Get chunks (optionally filtered by page range)
    query = select(DocumentChunk).where(DocumentChunk.document_id == body.document_id)
    if body.page_range:
        query = query.where(DocumentChunk.page_number.in_(body.page_range))
    chunks_result = await db.execute(query.limit(25))
    chunks = chunks_result.scalars().all()
    content = "\n\n".join([c.content for c in chunks])

    notes_content = await rag_service.generate_notes(content, body.note_type, doc.detected_subject or "Engineering")

    # Auto-save
    note = Note(
        user_id=current_user.id,
        document_id=body.document_id,
        title=f"{doc.title} – {body.note_type.title()} Notes",
        content=notes_content,
        note_type=body.note_type,
        tags=doc.key_topics[:5] if doc.key_topics else [],
    )
    db.add(note)
    current_user.xp_points += 10
    await db.commit()
    await db.refresh(note)

    return {"id": note.id, "title": note.title, "content": notes_content, "note_type": body.note_type}


@router.get("/")
async def list_notes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Note).where(Note.user_id == current_user.id).order_by(Note.created_at.desc())
    )
    notes = result.scalars().all()
    return [{"id": n.id, "title": n.title, "note_type": n.note_type, "tags": n.tags, "created_at": n.created_at} for n in notes]


@router.get("/{note_id}")
async def get_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.user_id == current_user.id)
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return {"id": note.id, "title": note.title, "content": note.content, "note_type": note.note_type, "tags": note.tags}


@router.delete("/{note_id}")
async def delete_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.user_id == current_user.id)
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    await db.delete(note)
    await db.commit()
    return {"message": "Note deleted"}
