# 🎓 Enginuity AI – Engineering Learning Assistant

> **AI-powered learning platform for engineering students.** Upload PDFs, chat with AI, generate quizzes, create flashcards, and track your progress with gamification.

---

## 🏃 Quick Start (2 minutes)

### Frontend (already running)
```bash
cd frontend
npm run dev
# → http://localhost:3000
```

### Backend
```bash
cd backend

# Install dependencies (first time only)
pip install fastapi "uvicorn[standard]" python-multipart pydantic pydantic-settings \
  aiosqlite "sqlalchemy[asyncio]" "python-jose[cryptography]" "passlib[bcrypt]" \
  python-dotenv aiofiles httpx openai langchain langchain-openai langchain-community \
  langchain-text-splitters tiktoken pymupdf faiss-cpu "pydantic[email]"

# Add your OpenAI key to .env
# Edit backend/.env → set OPENAI_API_KEY=sk-...

# Start server
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
# → http://localhost:8000
# → API Docs: http://localhost:8000/docs
```

---

## 🔑 OpenAI API Key

Edit `backend/.env`:
```env
OPENAI_API_KEY=sk-your-actual-key-here
```
> Get your key at https://platform.openai.com/api-keys
> The app works without a key (PDF upload, chunking, auth) but AI features require it.

---

## 📁 Project Structure

```
enginuity ai/
├── frontend/                  # Next.js 15 + Tailwind CSS
│   └── src/
│       ├── app/
│       │   ├── page.tsx               # Landing page
│       │   ├── auth/login/            # Login
│       │   ├── auth/register/         # Register
│       │   └── dashboard/
│       │       ├── layout.tsx         # Sidebar layout
│       │       ├── page.tsx           # Dashboard home
│       │       ├── documents/         # PDF manager
│       │       ├── chat/              # AI Chat
│       │       ├── quiz/              # Quiz & Exam
│       │       ├── notes/             # Smart Notes
│       │       ├── flashcards/        # Flashcards
│       │       └── analytics/         # Analytics
│       ├── lib/
│       │   ├── api.ts                 # All API calls
│       │   └── store.ts               # Zustand state
│       └── providers/
│           └── QueryProvider.tsx
│
└── backend/                   # FastAPI + SQLite/PostgreSQL
    ├── main.py                        # App entry point
    ├── .env                           # Config (edit this!)
    ├── data/                          # Auto-created
    │   ├── enginuity_dev.db           # SQLite database
    │   ├── uploads/                   # PDF storage
    │   └── vector_store/              # FAISS indexes
    └── app/
        ├── core/
        │   ├── config.py              # Settings
        │   ├── database.py            # SQLAlchemy engine
        │   └── security.py            # JWT auth
        ├── models/
        │   ├── user.py                # User model
        │   └── document.py            # All other models
        ├── services/
        │   └── rag_service.py         # RAG AI engine
        └── api/v1/
            ├── auth.py                # Register, Login, Me
            ├── documents.py           # Upload, Process, List
            ├── chat.py                # Multi-turn AI chat
            ├── quiz.py                # Generate & Submit
            ├── notes.py               # Auto-generate notes
            ├── flashcards.py          # Spaced repetition
            └── analytics.py          # Dashboard metrics
```

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📄 **PDF Intelligence** | Upload PDFs → auto-extract, chunk, embed into FAISS vector store |
| 🧠 **RAG Chat** | Ask questions → retrieve relevant chunks → GPT-4o answers |
| 🎓 **6 AI Modes** | General, Exam, Interview, Coding, Teach, ELI5 |
| 🌍 **Multi-language** | English, Hindi (हिंदी), Kannada (ಕನ್ನಡ) |
| 🔍 **Subject Detection** | Auto-detects DSA, OS, DBMS, CN, AI/ML, Mathematics |
| 📝 **Smart Notes** | Bullet, Detailed, Mind Map, Revision Sheet |
| 🃏 **Flashcards** | AI-generated Q&A with spaced-repetition tracking |
| 🧪 **Quiz Engine** | MCQ, Subjective (2/10-mark), Flashcard modes |
| 📊 **Analytics** | XP bar chart, subjects pie chart, weak areas, recommendations |
| 🔥 **Gamification** | Daily streaks, XP points, levels (Beginner→Expert), badges |
| 🔐 **Auth** | JWT-based register/login, secure password hashing |
| 🗣️ **TTS** | Browser text-to-speech for AI responses |

---

## 🗄️ Database Schema

| Table | Purpose |
|-------|---------|
| `users` | Auth, XP, streaks, level |
| `documents` | PDF metadata, subject, summary |
| `document_chunks` | Text chunks with page numbers |
| `chat_sessions` | Multi-turn conversations |
| `chat_messages` | Individual messages with sources |
| `notes` | AI-generated study notes |
| `flashcards` | Q&A cards with review tracking |
| `streaks` | Daily study activity |
| `quiz_results` | Quiz scores and weak topics |

---

## 🚀 Production Deployment

### PostgreSQL
```env
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/enginuity
```

### Docker
```bash
docker-compose up --build
```

### Environment Variables for Production
```env
APP_ENV=production
SECRET_KEY=<64-char-random-string>
OPENAI_API_KEY=sk-...
DATABASE_URL=postgresql+asyncpg://...
USE_S3=true
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET_NAME=enginuity-pdfs
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Create account |
| POST | `/api/v1/auth/login` | Get JWT token |
| GET | `/api/v1/auth/me` | Current user |
| POST | `/api/v1/documents/upload` | Upload PDF |
| GET | `/api/v1/documents/` | List documents |
| POST | `/api/v1/chat/message` | Send AI message |
| POST | `/api/v1/quiz/generate` | Generate quiz |
| POST | `/api/v1/quiz/submit` | Submit quiz |
| POST | `/api/v1/notes/generate` | Generate notes |
| POST | `/api/v1/flashcards/generate` | Generate flashcards |
| GET | `/api/v1/analytics/dashboard` | Full dashboard data |

> Interactive API docs: **http://localhost:8000/docs**
