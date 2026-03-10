"""
Chats API router.
"""
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db
from ..services.telegram_service import account_manager

router = APIRouter(prefix="/chats", tags=["chats"])


class SendMessageRequest(BaseModel):
    text: str


@router.get("/")
async def list_chats():
    async with get_db() as db:
        rows = await db.execute("""
            SELECT c.*, a.first_name as account_name
            FROM chats c
            LEFT JOIN accounts a ON c.account_id = a.id
            ORDER BY c.last_message_at DESC
        """)
        return [dict(r) for r in await rows.fetchall()]


@router.get("/{chat_id}/messages")
async def get_messages(chat_id: str):
    async with get_db() as db:
        rows = await db.execute(
            "SELECT * FROM messages WHERE chat_id=? ORDER BY timestamp ASC",
            (chat_id,)
        )
        msgs = [dict(r) for r in await rows.fetchall()]

        # Mark as read
        await db.execute(
            "UPDATE chats SET unread_count=0 WHERE id=?", (chat_id,)
        )
        await db.execute(
            "UPDATE messages SET is_read=1 WHERE chat_id=?", (chat_id,)
        )
        await db.commit()
    return msgs


@router.post("/{chat_id}/send")
async def send_message(chat_id: str, req: SendMessageRequest):
    """Send a manual message in a chat."""
    async with get_db() as db:
        row = await db.execute("SELECT * FROM chats WHERE id=?", (chat_id,))
        chat = await row.fetchone()
        if not chat:
            raise HTTPException(404, "Chat not found")
        chat = dict(chat)

    result = await account_manager.send_message(
        chat["account_id"], chat["user_id"], req.text
    )

    if result["success"]:
        async with get_db() as db:
            msg_id = str(uuid.uuid4())
            await db.execute("""
                INSERT INTO messages (id, chat_id, role, text, timestamp, tg_message_id)
                VALUES (?, ?, 'outgoing', ?, ?, ?)
            """, (msg_id, chat_id, req.text,
                  datetime.now().strftime("%H:%M"), result.get("message_id")))
            await db.execute(
                "UPDATE chats SET last_message=?, last_message_at=? WHERE id=?",
                (req.text[:100], datetime.now().strftime("%H:%M"), chat_id)
            )
            await db.commit()

    return result


@router.post("/{chat_id}/toggle-ai")
async def toggle_ai(chat_id: str):
    """Toggle AI mode for a chat."""
    async with get_db() as db:
        row = await db.execute("SELECT ai_active FROM chats WHERE id=?", (chat_id,))
        chat = await row.fetchone()
        if not chat:
            raise HTTPException(404, "Chat not found")
        new_state = 0 if chat["ai_active"] else 1
        await db.execute(
            "UPDATE chats SET ai_active=?, ai_stopped=0 WHERE id=?",
            (new_state, chat_id)
        )
        await db.commit()
    return {"ai_active": bool(new_state)}


@router.delete("/{chat_id}")
async def delete_chat(chat_id: str):
    async with get_db() as db:
        await db.execute("DELETE FROM messages WHERE chat_id=?", (chat_id,))
        await db.execute("DELETE FROM chats WHERE id=?", (chat_id,))
        await db.commit()
    return {"success": True}
