"""
Proxies API router.
"""
import uuid
import json
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..models.database import get_db
from ..services.telegram_service import account_manager

router = APIRouter(prefix="/proxies", tags=["proxies"])


class ProxyCreate(BaseModel):
    type: str = "socks5"
    host: str
    port: int
    username: Optional[str] = None
    password: Optional[str] = None


class ProxyBulkCreate(BaseModel):
    proxies: List[str]  # Format: "type://user:pass@host:port" or "host:port:user:pass"


def parse_proxy_string(s: str) -> Optional[dict]:
    """Parse proxy string in various formats."""
    s = s.strip()
    if not s:
        return None

    # Format: socks5://user:pass@host:port
    if "://" in s:
        from urllib.parse import urlparse
        parsed = urlparse(s)
        return {
            "type": parsed.scheme or "socks5",
            "host": parsed.hostname,
            "port": parsed.port or 1080,
            "username": parsed.username,
            "password": parsed.password,
        }

    # Format: host:port:user:pass or host:port
    parts = s.split(":")
    if len(parts) >= 2:
        return {
            "type": "socks5",
            "host": parts[0],
            "port": int(parts[1]),
            "username": parts[2] if len(parts) > 2 else None,
            "password": parts[3] if len(parts) > 3 else None,
        }

    return None


@router.get("/")
async def list_proxies():
    async with get_db() as db:
        rows = await db.execute("SELECT * FROM proxies ORDER BY created_at DESC")
        proxies = [dict(r) for r in await rows.fetchall()]
    return proxies


@router.post("/")
async def add_proxy(proxy: ProxyCreate):
    proxy_id = str(uuid.uuid4())
    async with get_db() as db:
        await db.execute("""
            INSERT INTO proxies (id, type, host, port, username, password, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'unused', ?)
        """, (proxy_id, proxy.type, proxy.host, proxy.port,
              proxy.username, proxy.password, datetime.now().isoformat()))
        await db.commit()
    return {"id": proxy_id, "success": True}


@router.post("/bulk")
async def add_proxies_bulk(req: ProxyBulkCreate):
    """Add multiple proxies at once."""
    added = 0
    errors = []
    async with get_db() as db:
        for line in req.proxies:
            parsed = parse_proxy_string(line)
            if not parsed:
                errors.append(f"Cannot parse: {line}")
                continue
            proxy_id = str(uuid.uuid4())
            await db.execute("""
                INSERT INTO proxies (id, type, host, port, username, password, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 'unused', ?)
            """, (proxy_id, parsed["type"], parsed["host"], parsed["port"],
                  parsed.get("username"), parsed.get("password"), datetime.now().isoformat()))
            added += 1
        await db.commit()
    return {"added": added, "errors": errors}


@router.post("/{proxy_id}/check")
async def check_proxy(proxy_id: str):
    """Check proxy connectivity."""
    async with get_db() as db:
        row = await db.execute("SELECT * FROM proxies WHERE id=?", (proxy_id,))
        proxy = await row.fetchone()
        if not proxy:
            raise HTTPException(404, "Proxy not found")
        proxy = dict(proxy)

    result = await account_manager.check_proxy(proxy)

    async with get_db() as db:
        await db.execute(
            "UPDATE proxies SET status=?, ping=? WHERE id=?",
            (result["status"], result.get("ping"), proxy_id)
        )
        await db.commit()

    return result


@router.delete("/{proxy_id}")
async def delete_proxy(proxy_id: str):
    async with get_db() as db:
        await db.execute("DELETE FROM proxies WHERE id=?", (proxy_id,))
        await db.commit()
    return {"success": True}
