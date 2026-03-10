"""
AI dialogue service using OpenAI API.
Manages conversation context and generates responses for Telegram chats.
"""
import logging
import json
from typing import Optional
from openai import AsyncOpenAI
from ..models.database import get_db

logger = logging.getLogger(__name__)


class AIService:
    """Handles AI-powered conversation continuation."""

    def __init__(self):
        self._client: Optional[AsyncOpenAI] = None

    async def _get_client(self) -> AsyncOpenAI:
        """Get or create OpenAI client with current settings."""
        async with get_db() as db:
            row = await db.execute(
                "SELECT value FROM settings WHERE key='openai_api_key'"
            )
            api_key_row = await row.fetchone()
            row2 = await db.execute(
                "SELECT value FROM settings WHERE key='openai_base_url'"
            )
            base_url_row = await row2.fetchone()

        api_key = api_key_row["value"] if api_key_row else ""
        base_url = base_url_row["value"] if base_url_row else "https://api.openai.com/v1"

        return AsyncOpenAI(api_key=api_key, base_url=base_url)

    async def generate_reply(
        self,
        chat_id: str,
        incoming_text: str,
        prompt_id: Optional[str] = None
    ) -> Optional[str]:
        """
        Generate AI reply for an incoming message.
        Returns None if AI should stop (stop token detected or no prompt).
        """
        try:
            # Load prompt
            if not prompt_id:
                return None

            async with get_db() as db:
                row = await db.execute(
                    "SELECT * FROM ai_prompts WHERE id=?", (prompt_id,)
                )
                prompt = await row.fetchone()
                if not prompt:
                    return None
                prompt = dict(prompt)

                # Load conversation history
                context_limit = prompt.get("context_messages", 10)
                row2 = await db.execute(
                    """SELECT role, text FROM messages
                       WHERE chat_id=?
                       ORDER BY timestamp DESC LIMIT ?""",
                    (chat_id, context_limit)
                )
                history_rows = await row2.fetchall()

            # Build messages array (reverse to get chronological order)
            messages = [{"role": "system", "content": prompt["system_prompt"]}]
            for msg in reversed(history_rows):
                role = "assistant" if msg["role"] == "outgoing" else "user"
                messages.append({"role": role, "content": msg["text"]})

            # Add current incoming message
            messages.append({"role": "user", "content": incoming_text})

            # Call OpenAI API
            client = await self._get_client()
            response = await client.chat.completions.create(
                model=prompt.get("model", "gpt-4o-mini"),
                messages=messages,
                temperature=float(prompt.get("temperature", 0.8)),
                max_tokens=int(prompt.get("max_tokens", 300)),
            )

            reply_text = response.choices[0].message.content.strip()

            # Check for stop token
            stop_token = prompt.get("stop_token", "[STOP_AI]")
            if stop_token and stop_token in reply_text:
                # Clean stop token from reply
                reply_text = reply_text.replace(stop_token, "").strip()
                # Mark chat as AI stopped
                async with get_db() as db:
                    await db.execute(
                        "UPDATE chats SET ai_active=0, ai_stopped=1 WHERE id=?",
                        (chat_id,)
                    )
                    await db.commit()
                return reply_text if reply_text else None

            return reply_text

        except Exception as e:
            logger.error(f"AI generation error for chat {chat_id}: {e}")
            return None

    async def handle_incoming_message(
        self,
        account_id: str,
        user_id: int,
        text: str,
        tg_message_id: int
    ):
        """
        Handle an incoming Telegram message.
        Saves to DB and triggers AI reply if enabled.
        """
        import uuid
        from datetime import datetime
        from .telegram_service import account_manager

        try:
            async with get_db() as db:
                # Find or create chat
                row = await db.execute(
                    "SELECT * FROM chats WHERE account_id=? AND user_id=?",
                    (account_id, user_id)
                )
                chat = await row.fetchone()

                if not chat:
                    # Unknown user — create chat without AI
                    chat_id = str(uuid.uuid4())
                    await db.execute("""
                        INSERT INTO chats (id, account_id, user_id, ai_active, unread_count, last_message, last_message_at)
                        VALUES (?, ?, ?, 0, 1, ?, ?)
                    """, (chat_id, account_id, user_id, text[:100], datetime.now().strftime("%H:%M")))
                    await db.commit()

                    # Save message
                    msg_id = str(uuid.uuid4())
                    await db.execute("""
                        INSERT INTO messages (id, chat_id, role, text, timestamp, tg_message_id)
                        VALUES (?, ?, 'incoming', ?, ?, ?)
                    """, (msg_id, chat_id, text, datetime.now().strftime("%H:%M"), tg_message_id))
                    await db.commit()
                    return

                chat = dict(chat)
                chat_id = chat["id"]

                # Update unread count and last message
                await db.execute("""
                    UPDATE chats SET unread_count=unread_count+1, last_message=?, last_message_at=?
                    WHERE id=?
                """, (text[:100], datetime.now().strftime("%H:%M"), chat_id))

                # Save incoming message
                msg_id = str(uuid.uuid4())
                await db.execute("""
                    INSERT INTO messages (id, chat_id, role, text, timestamp, tg_message_id)
                    VALUES (?, ?, 'incoming', ?, ?, ?)
                """, (msg_id, chat_id, text, datetime.now().strftime("%H:%M"), tg_message_id))
                await db.commit()

                # Update replied count in campaign
                if chat.get("campaign_id"):
                    await db.execute(
                        "UPDATE campaigns SET replied_count=replied_count+1 WHERE id=?",
                        (chat["campaign_id"],)
                    )
                    await db.commit()

            # Generate AI reply if enabled
            if chat.get("ai_active") and not chat.get("ai_stopped"):
                # Get campaign's prompt_id
                prompt_id = None
                if chat.get("campaign_id"):
                    async with get_db() as db:
                        row = await db.execute(
                            "SELECT ai_prompt_id FROM campaigns WHERE id=?",
                            (chat["campaign_id"],)
                        )
                        camp = await row.fetchone()
                        if camp:
                            prompt_id = camp["ai_prompt_id"]

                if prompt_id:
                    reply = await self.generate_reply(chat_id, text, prompt_id)
                    if reply:
                        # Send AI reply
                        result = await account_manager.send_message(account_id, user_id, reply)
                        if result["success"]:
                            async with get_db() as db:
                                out_id = str(uuid.uuid4())
                                await db.execute("""
                                    INSERT INTO messages (id, chat_id, role, text, timestamp, tg_message_id)
                                    VALUES (?, ?, 'outgoing', ?, ?, ?)
                                """, (out_id, chat_id, reply,
                                      datetime.now().strftime("%H:%M"),
                                      result.get("message_id")))
                                await db.execute(
                                    "UPDATE chats SET last_message=?, last_message_at=? WHERE id=?",
                                    (reply[:100], datetime.now().strftime("%H:%M"), chat_id)
                                )
                                await db.commit()

        except Exception as e:
            logger.error(f"Error handling incoming message: {e}", exc_info=True)


# Global instance
ai_service = AIService()
