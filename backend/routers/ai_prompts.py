"""
AI Prompts API router.
"""
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db

router = APIRouter(prefix="/ai-prompts", tags=["ai_prompts"])


class PromptCreate(BaseModel):
    name: str
    system_prompt: str
    model: str = "gpt-4o-mini"
    temperature: float = 0.8
    max_tokens: int = 300
    context_messages: int = 10
    stop_token: str = "[STOP_AI]"


@router.get("/")
async def list_prompts():
    async with get_db() as db:
        rows = await db.execute("SELECT * FROM ai_prompts ORDER BY created_at DESC")
        return [dict(r) for r in await rows.fetchall()]


@router.post("/")
async def create_prompt(req: PromptCreate):
    prompt_id = str(uuid.uuid4())
    now = datetime.now().isoformat()
    async with get_db() as db:
        await db.execute("""
            INSERT INTO ai_prompts
            (id, name, system_prompt, model, temperature, max_tokens, context_messages, stop_token, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (prompt_id, req.name, req.system_prompt, req.model,
              req.temperature, req.max_tokens, req.context_messages, req.stop_token, now, now))
        await db.commit()
    return {"id": prompt_id, "success": True}


@router.put("/{prompt_id}")
async def update_prompt(prompt_id: str, req: PromptCreate):
    async with get_db() as db:
        await db.execute("""
            UPDATE ai_prompts SET
                name=?, system_prompt=?, model=?, temperature=?,
                max_tokens=?, context_messages=?, stop_token=?, updated_at=?
            WHERE id=?
        """, (req.name, req.system_prompt, req.model, req.temperature,
              req.max_tokens, req.context_messages, req.stop_token,
              datetime.now().isoformat(), prompt_id))
        await db.commit()
    return {"success": True}


@router.delete("/{prompt_id}")
async def delete_prompt(prompt_id: str):
    async with get_db() as db:
        await db.execute("DELETE FROM ai_prompts WHERE id=?", (prompt_id,))
        await db.commit()
    return {"success": True}
