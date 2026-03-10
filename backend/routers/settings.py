"""
Settings API router.
"""
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict
from ..models.database import get_db

router = APIRouter(prefix="/settings", tags=["settings"])


class SettingsUpdate(BaseModel):
    settings: Dict[str, str]


@router.get("/")
async def get_settings():
    async with get_db() as db:
        rows = await db.execute("SELECT key, value FROM settings")
        settings = {r["key"]: r["value"] for r in await rows.fetchall()}
    # Mask API key
    if settings.get("openai_api_key"):
        key = settings["openai_api_key"]
        settings["openai_api_key_masked"] = f"sk-...{key[-4:]}" if len(key) > 8 else "****"
    return settings


@router.put("/")
async def update_settings(req: SettingsUpdate):
    async with get_db() as db:
        for key, value in req.settings.items():
            await db.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
                (key, value)
            )
        await db.commit()
    return {"success": True}


@router.get("/stats")
async def get_dashboard_stats():
    """Get dashboard statistics."""
    async with get_db() as db:
        # Accounts stats
        row = await db.execute("SELECT COUNT(*) as total FROM accounts")
        total_accounts = (await row.fetchone())["total"]
        row = await db.execute("SELECT COUNT(*) as c FROM accounts WHERE status='active'")
        active_accounts = (await row.fetchone())["c"]
        row = await db.execute("SELECT COUNT(*) as c FROM accounts WHERE status='banned'")
        banned_accounts = (await row.fetchone())["c"]

        # Messages sent today
        row = await db.execute("SELECT SUM(sent_today) as total FROM accounts")
        sent_today = (await row.fetchone())["total"] or 0

        # Active dialogs
        row = await db.execute("SELECT COUNT(*) as c FROM chats WHERE ai_active=1")
        active_dialogs = (await row.fetchone())["c"]
        row = await db.execute("SELECT COUNT(*) as c FROM chats WHERE unread_count > 0")
        unread_chats = (await row.fetchone())["c"]

        # Proxies
        row = await db.execute("SELECT COUNT(*) as total FROM proxies")
        total_proxies = (await row.fetchone())["total"]
        row = await db.execute("SELECT COUNT(*) as c FROM proxies WHERE status='ok'")
        ok_proxies = (await row.fetchone())["c"]

        # Campaigns
        row = await db.execute("SELECT * FROM campaigns WHERE status='running'")
        running_campaigns = [dict(r) for r in await row.fetchall()]

    return {
        "accounts": {
            "total": total_accounts,
            "active": active_accounts,
            "banned": banned_accounts,
        },
        "messages": {
            "sent_today": sent_today,
        },
        "dialogs": {
            "active": active_dialogs,
            "unread": unread_chats,
        },
        "proxies": {
            "total": total_proxies,
            "ok": ok_proxies,
        },
        "running_campaigns": running_campaigns,
    }
