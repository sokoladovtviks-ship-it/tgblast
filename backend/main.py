"""
TGBlast Backend — FastAPI application.
Runs on port 8765 by default.
"""
import logging
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .models.database import init_db
from .routers import accounts, proxies, campaigns, ai_prompts, chats, parser, settings
from .services.telegram_service import account_manager
from .services.ai_service import ai_service
from .static_server import mount_frontend

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info("TGBlast backend starting...")

    # Initialize database
    await init_db()
    logger.info("Database initialized")

    # Register AI message handler
    account_manager.add_message_handler(
        lambda acc_id, event: ai_service.handle_incoming_message(
            acc_id,
            event.sender_id,
            event.message.text or "",
            event.message.id
        )
    )

    # Auto-connect accounts that have session strings
    from .models.database import get_db
    async with get_db() as db:
        rows = await db.execute(
            "SELECT * FROM accounts WHERE session_string IS NOT NULL AND session_string != ''"
        )
        saved_accounts = [dict(r) for r in await rows.fetchall()]

    for account in saved_accounts:
        proxy_data = None
        if account.get("proxy_id"):
            async with get_db() as db:
                row = await db.execute("SELECT * FROM proxies WHERE id=?", (account["proxy_id"],))
                p = await row.fetchone()
                if p:
                    proxy_data = dict(p)
        try:
            result = await account_manager.connect_account(account, proxy_data)
            logger.info(f"Auto-connected account {account['phone']}: {result.get('status')}")
        except Exception as e:
            logger.warning(f"Failed to auto-connect {account['phone']}: {e}")

    logger.info("TGBlast backend ready")
    yield

    # Shutdown
    logger.info("TGBlast backend shutting down...")
    await account_manager.disconnect_all()


app = FastAPI(
    title="TGBlast API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS — allow Electron/React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(accounts.router)
app.include_router(proxies.router)
app.include_router(campaigns.router)
app.include_router(ai_prompts.router)
app.include_router(chats.router)
app.include_router(parser.router)
app.include_router(settings.router)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.get("/")
async def root():
    return {"message": "TGBlast API", "docs": "/docs"}

# Mount built frontend (if dist/ exists)
mount_frontend(app)
