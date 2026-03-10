"""
Parser API router — parse members from Telegram chats.
"""
import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db
from ..services.telegram_service import account_manager

router = APIRouter(prefix="/parser", tags=["parser"])


class ParseRequest(BaseModel):
    chat_links: List[str]
    account_id: str
    limit: int = 1000


@router.post("/parse")
async def parse_chats(req: ParseRequest):
    """Parse members from specified chats."""
    total_added = 0
    results = []

    for chat_link in req.chat_links:
        members = await account_manager.parse_chat_members(
            req.account_id, chat_link, req.limit
        )

        added = 0
        async with get_db() as db:
            for m in members:
                try:
                    await db.execute("""
                        INSERT OR IGNORE INTO parsed_users
                        (id, chat_link, user_id, username, first_name, last_name, is_bot, parsed_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        str(uuid.uuid4()), chat_link, m["user_id"],
                        m.get("username"), m.get("first_name"), m.get("last_name"),
                        1 if m.get("is_bot") else 0, datetime.now().isoformat()
                    ))
                    added += 1
                except Exception:
                    pass
            await db.commit()

        total_added += added
        results.append({"chat": chat_link, "parsed": len(members), "added": added})

    return {"total_added": total_added, "results": results}


@router.get("/users")
async def list_parsed_users(chat_link: str = None, limit: int = 500, offset: int = 0):
    """List parsed users, optionally filtered by chat."""
    async with get_db() as db:
        if chat_link:
            rows = await db.execute(
                "SELECT * FROM parsed_users WHERE chat_link=? LIMIT ? OFFSET ?",
                (chat_link, limit, offset)
            )
        else:
            rows = await db.execute(
                "SELECT * FROM parsed_users LIMIT ? OFFSET ?",
                (limit, offset)
            )
        return [dict(r) for r in await rows.fetchall()]


@router.get("/stats")
async def parser_stats():
    """Get parsing statistics."""
    async with get_db() as db:
        row = await db.execute("SELECT COUNT(*) as total FROM parsed_users")
        total = (await row.fetchone())["total"]
        row2 = await db.execute(
            "SELECT chat_link, COUNT(*) as count FROM parsed_users GROUP BY chat_link"
        )
        by_chat = [dict(r) for r in await row2.fetchall()]
    return {"total": total, "by_chat": by_chat}


@router.delete("/users")
async def clear_parsed_users(chat_link: str = None):
    """Clear parsed users."""
    async with get_db() as db:
        if chat_link:
            await db.execute("DELETE FROM parsed_users WHERE chat_link=?", (chat_link,))
        else:
            await db.execute("DELETE FROM parsed_users")
        await db.commit()
    return {"success": True}
