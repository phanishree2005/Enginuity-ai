"""
Enginuity AI – FastAPI Backend
"""
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from app.core.config import settings
from app.core.database import init_db
from app.api.v1 import auth, documents, chat, quiz, analytics, notes, flashcards


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.VECTOR_STORE_PATH, exist_ok=True)
    await init_db()
    yield


app = FastAPI(
    title="Enginuity AI API",
    description="AI-Powered Engineering Learning Assistant",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files locally
if not settings.USE_S3 and os.path.exists(settings.UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router,        prefix="/api/v1/auth",       tags=["Auth"])
app.include_router(documents.router,   prefix="/api/v1/documents",  tags=["Documents"])
app.include_router(chat.router,        prefix="/api/v1/chat",       tags=["Chat"])
app.include_router(quiz.router,        prefix="/api/v1/quiz",       tags=["Quiz"])
app.include_router(analytics.router,   prefix="/api/v1/analytics",  tags=["Analytics"])
app.include_router(notes.router,       prefix="/api/v1/notes",      tags=["Notes"])
app.include_router(flashcards.router,  prefix="/api/v1/flashcards", tags=["Flashcards"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "Enginuity AI"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
