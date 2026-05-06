"""Analytics API"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, ChatSession, ChatMessage, QuizResult, Streak

router = APIRouter()


@router.get("/dashboard")
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Full analytics dashboard data."""
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    # Document stats
    docs_result = await db.execute(
        select(func.count(Document.id)).where(Document.user_id == current_user.id)
    )
    total_docs = docs_result.scalar() or 0

    # Chat stats
    chat_result = await db.execute(
        select(func.count(ChatMessage.id))
        .join(ChatSession, ChatMessage.session_id == ChatSession.id)
        .where(ChatSession.user_id == current_user.id)
    )
    total_messages = chat_result.scalar() or 0

    # Quiz stats
    quiz_result = await db.execute(
        select(QuizResult).where(QuizResult.user_id == current_user.id)
    )
    quizzes = quiz_result.scalars().all()
    avg_score = sum(q.score for q in quizzes) / len(quizzes) if quizzes else 0

    # Recent streaks (last 30 days)
    streaks_result = await db.execute(
        select(Streak)
        .where(Streak.user_id == current_user.id, Streak.date >= month_ago)
        .order_by(Streak.date.asc())
    )
    streak_data = streaks_result.scalars().all()

    # Subjects covered from documents
    subjects_result = await db.execute(
        select(Document.detected_subject, func.count(Document.id))
        .where(Document.user_id == current_user.id)
        .group_by(Document.detected_subject)
    )
    subjects = {row[0]: row[1] for row in subjects_result.all() if row[0]}

    # XP history (weekly breakdown)
    xp_history = []
    for i in range(7):
        day = now - timedelta(days=6-i)
        day_streak = next((s for s in streak_data if s.date.date() == day.date()), None)
        xp_history.append({
            "date": day.strftime("%a"),
            "xp": day_streak.xp_earned if day_streak else 0,
            "minutes": day_streak.minutes_studied if day_streak else 0,
        })

    return {
        "user": {
            "name": current_user.name,
            "level": current_user.level,
            "xp_points": current_user.xp_points,
            "streak_count": current_user.streak_count,
            "streak_freeze": current_user.streak_freeze,
        },
        "stats": {
            "total_documents": total_docs,
            "total_messages": total_messages,
            "total_quizzes": len(quizzes),
            "average_quiz_score": round(avg_score, 1),
        },
        "subjects_covered": subjects,
        "xp_history": xp_history,
        "weak_areas": _aggregate_weak_topics(quizzes),
        "recommendations": _generate_recommendations(subjects, avg_score),
    }


def _aggregate_weak_topics(quizzes: list) -> list:
    topic_count = {}
    for q in quizzes:
        for topic in (q.weak_topics or []):
            topic_count[topic] = topic_count.get(topic, 0) + 1
    return sorted(topic_count.items(), key=lambda x: x[1], reverse=True)[:5]


def _generate_recommendations(subjects: dict, avg_score: float) -> list:
    recommendations = []
    if avg_score < 60:
        recommendations.append("📚 Focus on reviewing fundamentals – your quiz scores show room for improvement")
    if "DSA" not in subjects:
        recommendations.append("💻 Upload DSA notes to prepare for coding interviews")
    if len(subjects) < 3:
        recommendations.append("📖 Upload more subjects to get comprehensive coverage")
    recommendations.append("🔥 Maintain your daily streak to earn bonus XP multipliers")
    return recommendations


@router.post("/record-session")
async def record_study_session(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a study session for streak tracking."""
    minutes = body.get("minutes_studied", 0)
    xp = body.get("xp_earned", 0)
    topics = body.get("topics", [])

    # Check if streak exists for today
    today = datetime.utcnow().date()
    streaks_result = await db.execute(
        select(Streak).where(
            Streak.user_id == current_user.id,
            func.date(Streak.date) == today
        )
    )
    streak = streaks_result.scalar_one_or_none()

    if streak:
        streak.minutes_studied += minutes
        streak.xp_earned += xp
        streak.topics_covered = list(set(streak.topics_covered + topics))
    else:
        streak = Streak(
            user_id=current_user.id,
            minutes_studied=minutes,
            xp_earned=xp,
            topics_covered=topics,
        )
        db.add(streak)
        current_user.streak_count += 1
        current_user.xp_points += 25  # Streak bonus

    await db.commit()
    return {"message": "Session recorded", "streak_count": current_user.streak_count}
