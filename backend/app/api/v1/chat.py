"""Chat API – Multi-turn RAG conversations"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, ChatSession, ChatMessage
from app.services.rag_service import rag_service

router = APIRouter()

class ChatRequest(BaseModel):
    document_id: Optional[int] = None
    session_id: Optional[int] = None
    message: str
    mode: str = "general"  # general, exam, interview, coding, teach, eli5
    language: str = "en"


@router.post("/message")
async def send_message(
    body: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get or create chat session
    if body.session_id:
        result = await db.execute(
            select(ChatSession).where(
                ChatSession.id == body.session_id,
                ChatSession.user_id == current_user.id
            )
        )
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        session = ChatSession(
            user_id=current_user.id,
            document_id=body.document_id,
            mode=body.mode,
            language=body.language,
            title=body.message[:80],
        )
        db.add(session)
        await db.flush()

    # Load chat history
    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at.desc())
        .limit(12)
    )
    messages = list(reversed(history_result.scalars().all()))
    history = [{"role": m.role, "content": m.content} for m in messages]

    # Get document subject
    subject = None
    if session.document_id:
        doc_result = await db.execute(
            select(Document).where(Document.id == session.document_id)
        )
        doc = doc_result.scalar_one_or_none()
        if doc:
            subject = doc.detected_subject

    # Retrieve relevant chunks
    context_chunks = []
    if session.document_id:
        context_chunks = await rag_service.retrieve_chunks(
            session.document_id, body.message, k=5
        )

    # Generate answer
    answer_data = await rag_service.generate_answer(
        query=body.message,
        context_chunks=context_chunks,
        chat_history=history,
        mode=body.mode,
        language=body.language,
        subject=subject,
    )

    # Save messages
    user_msg = ChatMessage(session_id=session.id, role="user", content=body.message)
    ai_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=answer_data["answer"],
        sources=answer_data["sources"],
        tokens_used=answer_data["tokens_used"],
    )
    db.add_all([user_msg, ai_msg])

    # Award XP for chat usage
    current_user.xp_points += 5
    await db.commit()
    await db.refresh(session)

    return {
        "session_id": session.id,
        "answer": answer_data["answer"],
        "sources": answer_data["sources"],
        "tokens_used": answer_data["tokens_used"],
        "xp_earned": 5,
    }


@router.get("/sessions")
async def get_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.created_at.desc())
        .limit(20)
    )
    sessions = result.scalars().all()
    return [
        {"id": s.id, "title": s.title, "mode": s.mode, "document_id": s.document_id, "created_at": s.created_at}
        for s in sessions
    ]


@router.get("/sessions/{session_id}/messages")
async def get_messages(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    s_result = await db.execute(
        select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    )
    if not s_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Session not found")

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
    )
    messages = result.scalars().all()
    return [{"id": m.id, "role": m.role, "content": m.content, "sources": m.sources, "created_at": m.created_at} for m in messages]


@router.delete("/sessions/{session_id}")
async def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.delete(session)
    await db.commit()
    return {"message": "Session deleted"}


@router.post("/explain-code")
async def explain_code(
    body: dict,
    current_user: User = Depends(get_current_user),
):
    """Explain code snippet with optional language conversion."""
    code = body.get("code", "")
    target_language = body.get("target_language")
    if not code:
        raise HTTPException(status_code=400, detail="Code is required")
    result = await rag_service.explain_code(code, target_language)
    return result
