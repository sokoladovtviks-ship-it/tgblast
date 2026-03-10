"""
Campaigns API router.
"""
import uuid
import json
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db
from ..services.campaign_service import campaign_scheduler

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


class CampaignCreate(BaseModel):
    name: str
    message_template: str
    target_chats: List[str] = []
    account_ids: List[str] = []
    delay_min: int = 45
    delay_max: int = 120
    daily_limit_per_account: int = 35
    ai_enabled: bool = False
    ai_prompt_id: Optional[str] = None


@router.get("/")
async def list_campaigns():
    async with get_db() as db:
        rows = await db.execute("SELECT * FROM campaigns ORDER BY created_at DESC")
        campaigns = [dict(r) for r in await rows.fetchall()]
    # Parse JSON fields
    for c in campaigns:
        c["target_chats"] = json.loads(c.get("target_chats") or "[]")
        c["account_ids"] = json.loads(c.get("account_ids") or "[]")
    return campaigns


@router.post("/")
async def create_campaign(req: CampaignCreate):
    campaign_id = str(uuid.uuid4())
    async with get_db() as db:
        await db.execute("""
            INSERT INTO campaigns
            (id, name, message_template, target_chats, account_ids,
             delay_min, delay_max, daily_limit_per_account, ai_enabled, ai_prompt_id,
             status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'idle', ?)
        """, (
            campaign_id, req.name, req.message_template,
            json.dumps(req.target_chats), json.dumps(req.account_ids),
            req.delay_min, req.delay_max, req.daily_limit_per_account,
            1 if req.ai_enabled else 0, req.ai_prompt_id,
            datetime.now().isoformat()
        ))
        await db.commit()
    return {"id": campaign_id, "success": True}


@router.put("/{campaign_id}")
async def update_campaign(campaign_id: str, req: CampaignCreate):
    async with get_db() as db:
        await db.execute("""
            UPDATE campaigns SET
                name=?, message_template=?, target_chats=?, account_ids=?,
                delay_min=?, delay_max=?, daily_limit_per_account=?,
                ai_enabled=?, ai_prompt_id=?
            WHERE id=?
        """, (
            req.name, req.message_template,
            json.dumps(req.target_chats), json.dumps(req.account_ids),
            req.delay_min, req.delay_max, req.daily_limit_per_account,
            1 if req.ai_enabled else 0, req.ai_prompt_id,
            campaign_id
        ))
        await db.commit()
    return {"success": True}


@router.post("/{campaign_id}/start")
async def start_campaign(campaign_id: str):
    async with get_db() as db:
        row = await db.execute("SELECT * FROM campaigns WHERE id=?", (campaign_id,))
        campaign = await row.fetchone()
        if not campaign:
            raise HTTPException(404, "Campaign not found")
        if dict(campaign)["status"] == "running":
            return {"success": False, "error": "Already running"}

    await campaign_scheduler.start_campaign(campaign_id)
    return {"success": True}


@router.post("/{campaign_id}/pause")
async def pause_campaign(campaign_id: str):
    await campaign_scheduler.pause_campaign(campaign_id)
    return {"success": True}


@router.post("/{campaign_id}/stop")
async def stop_campaign(campaign_id: str):
    await campaign_scheduler.stop_campaign(campaign_id)
    return {"success": True}


@router.delete("/{campaign_id}")
async def delete_campaign(campaign_id: str):
    await campaign_scheduler.stop_campaign(campaign_id)
    async with get_db() as db:
        await db.execute("DELETE FROM campaigns WHERE id=?", (campaign_id,))
        await db.commit()
    return {"success": True}
