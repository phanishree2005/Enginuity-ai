#!/usr/bin/env python
"""
Quick-start backend launcher that works without PostgreSQL/Redis
Uses SQLite for local development
"""
import subprocess
import sys
import os

# Patch settings for SQLite (no PostgreSQL needed for dev)
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./data/enginuity_dev.db")
os.environ.setdefault("SYNC_DATABASE_URL", "sqlite:///./data/enginuity_dev.db")
os.environ.setdefault("REDIS_URL", "memory://")

if __name__ == "__main__":
    import uvicorn
    os.makedirs("data/uploads", exist_ok=True)
    os.makedirs("data/vector_store", exist_ok=True)
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
