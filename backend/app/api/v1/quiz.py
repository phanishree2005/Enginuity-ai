"""Quiz API"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentChunk, QuizResult
from app.services.rag_service import rag_service

router = APIRouter()

class QuizGenerateRequest(BaseModel):
    document_id: int
    quiz_type: str = "mcq"         # mcq, subjective, flashcard
    difficulty: str = "medium"     # easy, medium, hard
    count: int = 10
    topic: Optional[str] = None

class QuizSubmitRequest(BaseModel):
    document_id: Optional[int] = None
    quiz_type: str
    score: float
    total_questions: int
    correct_answers: int
    time_taken_seconds: int
    weak_topics: list = []


@router.post("/generate")
async def generate_quiz(
    body: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get document
    result = await db.execute(
        select(Document).where(Document.id == body.document_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not doc.is_processed:
        raise HTTPException(status_code=400, detail="Document is still being processed")

    # Get representative chunks
    chunks_result = await db.execute(
        select(DocumentChunk).where(DocumentChunk.document_id == body.document_id).limit(20)
    )
    chunks = chunks_result.scalars().all()
    context = "\n\n".join([c.content for c in chunks])

    questions = await rag_service.generate_quiz(
        context=context,
        subject=doc.detected_subject or "Engineering",
        quiz_type=body.quiz_type,
        difficulty=body.difficulty,
        count=body.count,
    )
    return {
        "document_id": body.document_id,
        "subject": doc.detected_subject,
        "quiz_type": body.quiz_type,
        "difficulty": body.difficulty,
        "questions": questions,
    }


@router.post("/submit")
async def submit_quiz(
    body: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Save result
    result = QuizResult(
        user_id=current_user.id,
        document_id=body.document_id,
        quiz_type=body.quiz_type,
        score=body.score,
        total_questions=body.total_questions,
        correct_answers=body.correct_answers,
        time_taken_seconds=body.time_taken_seconds,
        weak_topics=body.weak_topics,
    )
    db.add(result)

    # Award XP based on score
    xp_earned = int(body.score * 2)
    current_user.xp_points += xp_earned

    # Level up logic
    xp = current_user.xp_points
    if xp >= 10000:
        current_user.level = "expert"
    elif xp >= 5000:
        current_user.level = "advanced"
    elif xp >= 1000:
        current_user.level = "intermediate"
    else:
        current_user.level = "beginner"

    await db.commit()
    return {
        "message": "Quiz submitted",
        "xp_earned": xp_earned,
        "new_total_xp": current_user.xp_points,
        "level": current_user.level,
    }


@router.get("/history")
async def get_quiz_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(QuizResult)
        .where(QuizResult.user_id == current_user.id)
        .order_by(QuizResult.created_at.desc())
        .limit(20)
    )
    results = result.scalars().all()
    return [
        {
            "id": r.id,
            "quiz_type": r.quiz_type,
            "score": r.score,
            "total_questions": r.total_questions,
            "correct_answers": r.correct_answers,
            "time_taken_seconds": r.time_taken_seconds,
            "weak_topics": r.weak_topics,
            "created_at": r.created_at,
        }
        for r in results
    ]
