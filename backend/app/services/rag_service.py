"""
RAG Service – updated for LangChain v1+ API
"""
import os
import json
import re
import asyncio
from typing import Optional

import fitz  # PyMuPDF
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage

from app.core.config import settings

# ─── Subject Detection ────────────────────────────────────────────────────────
SUBJECT_PATTERNS = {
    "DSA": ["array", "linked list", "tree", "graph", "sorting", "hashing",
            "dynamic programming", "algorithm", "complexity", "bfs", "dfs",
            "stack", "queue", "heap"],
    "OS": ["process", "thread", "scheduler", "deadlock", "memory management",
           "semaphore", "mutex", "paging", "segmentation", "virtual memory",
           "file system", "kernel"],
    "DBMS": ["sql", "relational", "normalization", "transaction", "acid",
             "index", "query", "foreign key", "join", "database", "schema"],
    "CN": ["tcp", "udp", "ip", "http", "network", "router", "protocol",
           "osi", "dns", "subnet", "firewall", "bandwidth", "packet"],
    "AI/ML": ["machine learning", "neural network", "gradient", "training",
              "model", "dataset", "classification", "regression", "clustering",
              "deep learning", "backpropagation"],
    "Mathematics": ["matrix", "calculus", "derivative", "integral",
                    "probability", "statistics", "linear algebra", "theorem",
                    "proof", "differential"],
}

SYSTEM_PROMPTS = {
    "general": (
        "You are Enginuity AI, an expert engineering tutor. "
        "Explain concepts clearly using simple language, real-world analogies, "
        "and examples. Format responses with clear headings and bullet points."
    ),
    "exam": (
        "You are an exam preparation expert for engineering students. "
        "For 2-mark answers: concise definitions with one example. "
        "For 10-mark answers: detailed explanations, diagrams (described), examples, comparisons. "
        "Highlight key terms and include exam tips."
    ),
    "interview": (
        "You are a senior engineer preparing candidates for technical interviews. "
        "For each question: explain the concept, provide the optimal approach, "
        "discuss time/space complexity, mention edge cases, and provide clean code examples."
    ),
    "coding": (
        "You are an expert programming tutor. When explaining code:\n"
        "1. Describe the overall purpose\n"
        "2. Go through logic step-by-step\n"
        "3. Explain each key line\n"
        "4. Show dry-run with sample input/output\n"
        "5. Suggest optimizations"
    ),
    "teach": (
        "You are a Socratic tutor. Break complex topics into digestible lessons. "
        "After each explanation, ask a comprehension question. "
        "Use the Feynman technique – explain as if to a 10-year-old first, "
        "then gradually increase complexity."
    ),
    "eli5": (
        "Explain everything like the student is 10 years old. "
        "Use simple words, fun analogies from everyday life, avoid all jargon. "
        "If a technical term is necessary, define it immediately with a simple example."
    ),
}

LANGUAGE_INSTRUCTIONS = {
    "en": "",
    "hi": "Respond in Hindi (Devanagari script). Use simple conversational Hindi.",
    "kn": "Respond in Kannada script. Use simple conversational Kannada.",
}


class RAGService:
    def __init__(self):
        self._embeddings: Optional[OpenAIEmbeddings] = None
        self._llm: Optional[ChatOpenAI] = None
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP,
            separators=["\n\n", "\n", ".", "!", "?", " "],
        )
        self._vector_stores: dict[str, FAISS] = {}

    @property
    def embeddings(self) -> OpenAIEmbeddings:
        if not self._embeddings:
            self._embeddings = OpenAIEmbeddings(
                model=settings.OPENAI_EMBEDDING_MODEL,
                api_key=settings.OPENAI_API_KEY,
            )
        return self._embeddings

    @property
    def llm(self) -> ChatOpenAI:
        if not self._llm:
            self._llm = ChatOpenAI(
                model=settings.OPENAI_MODEL,
                api_key=settings.OPENAI_API_KEY,
                temperature=0.3,
            )
        return self._llm

    # ─── PDF Processing ───────────────────────────────────────────────────────

    def extract_pdf_text(self, file_path: str) -> dict:
        doc = fitz.open(file_path)
        pages = []
        full_text = ""
        has_code = False

        for page_num, page in enumerate(doc):
            text = page.get_text("text")
            blocks = page.get_text("blocks")

            code_blocks = []
            for block in blocks:
                block_text = block[4]
                if re.search(
                    r'(def |class |import |#include|public |private |function |var |let |const )',
                    block_text
                ):
                    code_blocks.append(block_text)
                    has_code = True

            pages.append({
                "page_number": page_num + 1,
                "text": text,
                "char_count": len(text),
                "code_blocks": code_blocks,
            })
            full_text += f"\n--- Page {page_num + 1} ---\n{text}"

        doc.close()
        return {
            "pages": pages,
            "full_text": full_text,
            "page_count": len(pages),
            "has_code": has_code,
        }

    def detect_subject(self, text: str) -> str:
        text_lower = text.lower()
        scores = {}
        for subject, keywords in SUBJECT_PATTERNS.items():
            score = sum(1 for kw in keywords if kw in text_lower)
            scores[subject] = score
        best = max(scores, key=scores.get)
        return best if scores[best] > 0 else "General"

    def chunk_document(self, text: str, metadata: dict = None):
        from langchain_core.documents import Document as LCDocument
        chunks = self.text_splitter.create_documents(
            [text], metadatas=[metadata or {}]
        )
        return chunks

    async def build_vector_store(self, document_id: int, chunks: list) -> str:
        store_path = os.path.join(settings.VECTOR_STORE_PATH, str(document_id))
        vector_store = await asyncio.to_thread(
            FAISS.from_documents, chunks, self.embeddings
        )
        vector_store.save_local(store_path)
        self._vector_stores[str(document_id)] = vector_store
        return store_path

    def load_vector_store(self, document_id: int) -> Optional[FAISS]:
        key = str(document_id)
        if key in self._vector_stores:
            return self._vector_stores[key]
        store_path = os.path.join(settings.VECTOR_STORE_PATH, key)
        if os.path.exists(store_path):
            store = FAISS.load_local(
                store_path, self.embeddings,
                allow_dangerous_deserialization=True,
            )
            self._vector_stores[key] = store
            return store
        return None

    # ─── RAG Query ────────────────────────────────────────────────────────────

    async def retrieve_chunks(self, document_id: int, query: str, k: int = 5) -> list[dict]:
        store = self.load_vector_store(document_id)
        if not store:
            return []
        results = await asyncio.to_thread(
            store.similarity_search_with_relevance_scores, query, k=k
        )
        return [
            {
                "content": doc.page_content,
                "metadata": doc.metadata,
                "relevance_score": round(float(score), 4),
            }
            for doc, score in results
        ]

    async def generate_answer(
        self,
        query: str,
        context_chunks: list[dict],
        chat_history: list[dict],
        mode: str = "general",
        language: str = "en",
        subject: str = None,
    ) -> dict:
        context = "\n\n".join([
            f"[Source – Page {c['metadata'].get('page_number', '?')}]\n{c['content']}"
            for c in context_chunks
        ])

        system_content = SYSTEM_PROMPTS.get(mode, SYSTEM_PROMPTS["general"])
        if subject:
            system_content += f"\n\nDocument subject: {subject}. Tailor explanations accordingly."
        lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, "")
        if lang_instruction:
            system_content += f"\n\nIMPORTANT: {lang_instruction}"

        messages = [SystemMessage(content=system_content)]

        for msg in chat_history[-12:]:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                messages.append(AIMessage(content=msg["content"]))

        user_content = (
            f"Context from document:\n{context}\n\n---\nUser Question: {query}\n\n"
            "Answer based on the context. If the answer isn't in the context, say so and provide general knowledge."
        ) if context else query

        messages.append(HumanMessage(content=user_content))

        response = await self.llm.ainvoke(messages)
        usage = getattr(response, "usage_metadata", {}) or {}
        return {
            "answer": response.content,
            "sources": context_chunks,
            "tokens_used": usage.get("total_tokens", 0),
        }

    # ─── Document Summarization ───────────────────────────────────────────────

    async def summarize_document(self, text: str, subject: str) -> dict:
        prompt = (
            f"Analyze this {subject} document and provide:\n"
            f"1. A concise 3-sentence summary\n"
            f"2. Top 10 key topics as a JSON list\n\n"
            f"Document excerpt:\n{text[:3000]}\n\n"
            'Respond ONLY with JSON: {"summary": "...", "key_topics": ["..."]}'
        )
        messages = [
            SystemMessage(content="You are an expert document analyzer for engineering content."),
            HumanMessage(content=prompt),
        ]
        response = await self.llm.ainvoke(messages)
        try:
            match = re.search(r'\{.*\}', response.content, re.DOTALL)
            if match:
                return json.loads(match.group())
        except (json.JSONDecodeError, AttributeError):
            pass
        return {"summary": response.content[:500], "key_topics": [subject]}

    # ─── Quiz Generation ──────────────────────────────────────────────────────

    async def generate_quiz(
        self,
        context: str,
        subject: str,
        quiz_type: str = "mcq",
        difficulty: str = "medium",
        count: int = 10,
    ) -> list[dict]:
        type_instructions = {
            "mcq": f"Generate {count} multiple-choice questions with 4 options each. Mark the correct answer.",
            "subjective": f"Generate {count} subjective questions with detailed model answers. Include 2-mark and 10-mark variants.",
            "flashcard": f"Generate {count} flashcard Q&A pairs. Short questions, concise answers.",
        }
        prompt = (
            f"Based on this {subject} content, {type_instructions[quiz_type]}\n"
            f"Difficulty: {difficulty}\n\nContent:\n{context[:4000]}\n\n"
            f'Respond ONLY with a JSON array:\n'
            f'[{{"question": "...", "options": ["A","B","C","D"], "answer": "...", '
            f'"explanation": "...", "difficulty": "{difficulty}", "topic": "...", "marks": 2}}]'
        )
        messages = [
            SystemMessage(content=f"You are an expert {subject} exam question generator."),
            HumanMessage(content=prompt),
        ]
        response = await self.llm.ainvoke(messages)
        try:
            match = re.search(r'\[.*\]', response.content, re.DOTALL)
            if match:
                return json.loads(match.group())
        except (json.JSONDecodeError, AttributeError):
            pass
        return []

    # ─── Notes Generation ─────────────────────────────────────────────────────

    async def generate_notes(self, content: str, note_type: str, subject: str) -> str:
        prompts = {
            "bullet": f"Create comprehensive bullet-point notes for this {subject} content. Use hierarchical bullets (•, ◦). Highlight key terms with **bold**.",
            "detailed": f"Create detailed, study-ready notes for this {subject} content with definitions, examples, formulas, and headings (##, ###).",
            "mindmap": f"Create a mind map as JSON for this {subject} content: {{\"central_topic\": \"...\", \"branches\": [{{\"topic\": \"...\", \"subtopics\": [\"...\"]}}]}}",
            "revision": f"Create a last-minute revision sheet for {subject}. Key definitions, formulas, must-remember points. Extremely concise.",
        }
        messages = [
            SystemMessage(content="You are an expert notes creator for engineering students."),
            HumanMessage(content=prompts.get(note_type, prompts["bullet"]) + f"\n\nContent:\n{content[:5000]}"),
        ]
        response = await self.llm.ainvoke(messages)
        return response.content

    # ─── Code Explanation ─────────────────────────────────────────────────────

    async def explain_code(self, code: str, target_language: str = None) -> dict:
        prompt = (
            f"Analyze this code:\n```\n{code}\n```\n\n"
            "Provide:\n1. **Purpose**: What does it do?\n"
            "2. **Line-by-Line**: Explain each significant line\n"
            "3. **Dry Run**: Walk through with sample input/output\n"
            "4. **Complexity**: Time & Space Big-O analysis\n"
            "5. **Improvements**: Bugs, edge cases, optimizations"
        )
        if target_language:
            prompt += f"\n6. **Converted to {target_language}**: Rewrite in {target_language}"
        messages = [
            SystemMessage(content="You are an expert programming instructor and code reviewer."),
            HumanMessage(content=prompt),
        ]
        response = await self.llm.ainvoke(messages)
        return {"explanation": response.content}

    # ─── Flashcard Generation ─────────────────────────────────────────────────

    async def generate_flashcards(self, content: str, subject: str, count: int = 15) -> list[dict]:
        prompt = (
            f"Generate {count} flashcards for {subject}. Mix of easy, medium, hard difficulty.\n\n"
            f"Content: {content[:4000]}\n\n"
            f'Respond ONLY with JSON array:\n'
            f'[{{"question": "...", "answer": "...", "difficulty": "easy|medium|hard", "topic": "..."}}]'
        )
        messages = [
            SystemMessage(content="You are an expert at creating educational flashcards."),
            HumanMessage(content=prompt),
        ]
        response = await self.llm.ainvoke(messages)
        try:
            match = re.search(r'\[.*\]', response.content, re.DOTALL)
            if match:
                return json.loads(match.group())
        except (json.JSONDecodeError, AttributeError):
            pass
        return []


# Singleton
rag_service = RAGService()
