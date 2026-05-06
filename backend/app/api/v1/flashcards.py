"""Flashcards API"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentChunk, Flashcard
from app.services.rag_service import rag_service

router = APIRouter()

class GenerateFlashcardsRequest(BaseModel):
    document_id: int
    count: int = 15

class ReviewFlashcardRequest(BaseModel):
    flashcard_id: int
    correct: bool


@router.post("/generate")
async def generate_flashcards(
    body: GenerateFlashcardsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == body.document_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    chunks_result = await db.execute(
        select(DocumentChunk).where(DocumentChunk.document_id == body.document_id).limit(20)
    )
    chunks = chunks_result.scalars().all()
    content = "\n\n".join([c.content for c in chunks])

    cards_data = await rag_service.generate_flashcards(content, doc.detected_subject or "Engineering", body.count)

    cards = []
    for card in cards_data:
        fc = Flashcard(
            user_id=current_user.id,
            document_id=body.document_id,
            question=card.get("question", ""),
            answer=card.get("answer", ""),
            difficulty=card.get("difficulty", "medium"),
            topic=card.get("topic", doc.detected_subject),
        )
        db.add(fc)
        cards.append(fc)

    current_user.xp_points += 15
    await db.commit()
    for c in cards:
        await db.refresh(c)

    return [
        {"id": c.id, "question": c.question, "answer": c.answer, "difficulty": c.difficulty, "topic": c.topic}
        for c in cards
    ]


@router.get("/")
async def list_flashcards(
    document_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Flashcard).where(Flashcard.user_id == current_user.id)
    if document_id:
        query = query.where(Flashcard.document_id == document_id)
    result = await db.execute(query.order_by(Flashcard.created_at.desc()))
    cards = result.scalars().all()
    return [
        {"id": c.id, "question": c.question, "answer": c.answer,
         "difficulty": c.difficulty, "topic": c.topic,
         "times_reviewed": c.times_reviewed, "correct_count": c.correct_count}
        for c in cards
    ]


@router.post("/review")
async def review_flashcard(
    body: ReviewFlashcardRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Flashcard).where(Flashcard.id == body.flashcard_id, Flashcard.user_id == current_user.id)
    )
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Flashcard not found")

    card.times_reviewed += 1
    if body.correct:
        card.correct_count += 1
        current_user.xp_points += 3

    await db.commit()
    return {"message": "Review recorded", "accuracy": f"{(card.correct_count / card.times_reviewed * 100):.0f}%"}
