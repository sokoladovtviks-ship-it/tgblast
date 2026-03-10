"""
Accounts API router.
"""
import uuid
import json
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db
from ..services.telegram_service import account_manager

router = APIRouter(prefix="/accounts", tags=["accounts"])


class AddAccountRequest(BaseModel):
    phone: str
    proxy_id: Optional[str] = None


class VerifyCodeRequest(BaseModel):
    phone: str
    code: str
    phone_code_hash: str
    session_string: str
    proxy_id: Optional[str] = None
    password: Optional[str] = None  # 2FA password


@router.get("/")
async def list_accounts():
    async with get_db() as db:
        rows = await db.execute("SELECT * FROM accounts ORDER BY created_at DESC")
        accounts = [dict(r) for r in await rows.fetchall()]
    return accounts


@router.post("/send-code")
async def send_code(req: AddAccountRequest):
    """Step 1: Send verification code to phone."""
    proxy_data = None
    if req.proxy_id:
        async with get_db() as db:
            row = await db.execute("SELECT * FROM proxies WHERE id=?", (req.proxy_id,))
            p = await row.fetchone()
            if p:
                proxy_data = dict(p)

    result = await account_manager.send_code(req.phone, proxy_data)
    return result


@router.post("/import-session")
async def import_session(req: dict):
    """Import account via existing session string (no SMS needed)."""
    session_string = req.get("session_string", "").strip()
    proxy_id = req.get("proxy_id")

    if not session_string or len(session_string) < 50:
        return {"success": False, "error": "Session string слишком короткая или пустая"}

    proxy_data = None
    if proxy_id:
        async with get_db() as db:
            row = await db.execute("SELECT * FROM proxies WHERE id=?", (proxy_id,))
            p = await row.fetchone()
            if p:
                proxy_data = dict(p)

    # Validate session string via Telethon
    result = await account_manager.validate_session(session_string, proxy_data)

    if not result["success"]:
        return result

    # Check if account with this phone already exists
    phone = result.get("phone", "")
    async with get_db() as db:
        if phone:
            existing = await db.execute("SELECT id FROM accounts WHERE phone=?", (phone,))
            if await existing.fetchone():
                return {"success": False, "error": f"Аккаунт с номером {phone} уже добавлен"}

        account_id = str(uuid.uuid4())
        await db.execute("""
            INSERT INTO accounts
            (id, phone, first_name, last_name, username, status, proxy_id, session_string, created_at)
            VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
        """, (
            account_id,
            phone or f"unknown_{account_id[:8]}",
            result.get("first_name"), result.get("last_name"), result.get("username"),
            proxy_id, result["session_string"], datetime.now().isoformat()
        ))
        await db.commit()

    return {"success": True, "account_id": account_id, **result}


@router.post("/verify")
async def verify_account(req: VerifyCodeRequest):
    """Step 2: Verify code and add account."""
    proxy_data = None
    if req.proxy_id:
        async with get_db() as db:
            row = await db.execute("SELECT * FROM proxies WHERE id=?", (req.proxy_id,))
            p = await row.fetchone()
            if p:
                proxy_data = dict(p)

    result = await account_manager.sign_in(
        req.phone, req.code, req.phone_code_hash,
        req.session_string, proxy_data, password=req.password
    )

    if not result["success"]:
        return result

    # Save account to DB
    account_id = str(uuid.uuid4())
    async with get_db() as db:
        await db.execute("""
            INSERT INTO accounts
            (id, phone, first_name, last_name, username, status, proxy_id, session_string, created_at)
            VALUES (?, ?, ?, ?, ?, 'warming', ?, ?, ?)
        """, (
            account_id, req.phone,
            result.get("first_name"), result.get("last_name"), result.get("username"),
            req.proxy_id, result["session_string"], datetime.now().isoformat()
        ))
        await db.commit()

    return {"success": True, "account_id": account_id, **result}


@router.post("/{account_id}/connect")
async def connect_account(account_id: str):
    """Connect an existing account."""
    async with get_db() as db:
        row = await db.execute("SELECT * FROM accounts WHERE id=?", (account_id,))
        account = await row.fetchone()
        if not account:
            raise HTTPException(404, "Account not found")
        account = dict(account)

        proxy_data = None
        if account.get("proxy_id"):
            row2 = await db.execute("SELECT * FROM proxies WHERE id=?", (account["proxy_id"],))
            p = await row2.fetchone()
            if p:
                proxy_data = dict(p)

    result = await account_manager.connect_account(account, proxy_data)

    if result.get("session_string"):
        async with get_db() as db:
            await db.execute(
                "UPDATE accounts SET session_string=?, status=?, last_active=? WHERE id=?",
                (result["session_string"], result["status"], datetime.now().isoformat(), account_id)
            )
            await db.commit()

    return result


@router.delete("/{account_id}")
async def delete_account(account_id: str):
    async with get_db() as db:
        await db.execute("DELETE FROM accounts WHERE id=?", (account_id,))
        await db.commit()
    return {"success": True}


@router.post("/{account_id}/check")
async def check_account(account_id: str):
    """Check account status."""
    async with get_db() as db:
        row = await db.execute("SELECT * FROM accounts WHERE id=?", (account_id,))
        account = await row.fetchone()
        if not account:
            raise HTTPException(404, "Account not found")

    # Try to connect and check
    result = await connect_account(account_id)
    return result


@router.post("/{account_id}/assign-proxy")
async def assign_proxy(account_id: str, proxy_id: str):
    async with get_db() as db:
        await db.execute(
            "UPDATE accounts SET proxy_id=? WHERE id=?", (proxy_id, account_id)
        )
        await db.commit()
    return {"success": True}
