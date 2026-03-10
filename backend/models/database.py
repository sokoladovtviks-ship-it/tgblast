"""
SQLite database initialization and helpers using aiosqlite.
"""
import aiosqlite
import os

DB_PATH = os.environ.get("TGBLAST_DB", os.path.join(os.path.dirname(__file__), "..", "tgblast.db"))


def get_db():
    """Return aiosqlite connection context manager with Row factory."""
    return _DBContext(DB_PATH)


class _DBContext:
    def __init__(self, path: str):
        self._path = path
        self._conn = None

    async def __aenter__(self):
        self._conn = await aiosqlite.connect(self._path)
        self._conn.row_factory = aiosqlite.Row
        return self._conn

    async def __aexit__(self, *args):
        if self._conn:
            await self._conn.close()


async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS accounts (
                id TEXT PRIMARY KEY,
                phone TEXT NOT NULL UNIQUE,
                first_name TEXT,
                last_name TEXT,
                username TEXT,
                status TEXT DEFAULT 'warming',
                proxy_id TEXT,
                sent_today INTEGER DEFAULT 0,
                daily_limit INTEGER DEFAULT 15,
                warming_day INTEGER DEFAULT 1,
                session_string TEXT,
                last_active TEXT,
                created_at TEXT,
                FOREIGN KEY (proxy_id) REFERENCES proxies(id)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS proxies (
                id TEXT PRIMARY KEY,
                type TEXT NOT NULL,
                host TEXT NOT NULL,
                port INTEGER NOT NULL,
                username TEXT,
                password TEXT,
                status TEXT DEFAULT 'unused',
                ping INTEGER,
                country TEXT,
                assigned_account_id TEXT,
                created_at TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS campaigns (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                status TEXT DEFAULT 'idle',
                message_template TEXT NOT NULL,
                target_chats TEXT DEFAULT '[]',
                account_ids TEXT DEFAULT '[]',
                delay_min INTEGER DEFAULT 45,
                delay_max INTEGER DEFAULT 120,
                daily_limit_per_account INTEGER DEFAULT 35,
                ai_enabled INTEGER DEFAULT 0,
                ai_prompt_id TEXT,
                total_targets INTEGER DEFAULT 0,
                sent_count INTEGER DEFAULT 0,
                replied_count INTEGER DEFAULT 0,
                error_count INTEGER DEFAULT 0,
                started_at TEXT,
                finished_at TEXT,
                created_at TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS ai_prompts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                system_prompt TEXT NOT NULL,
                model TEXT DEFAULT 'gpt-4o-mini',
                temperature REAL DEFAULT 0.8,
                max_tokens INTEGER DEFAULT 300,
                context_messages INTEGER DEFAULT 10,
                stop_token TEXT DEFAULT '[STOP_AI]',
                created_at TEXT,
                updated_at TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS chats (
                id TEXT PRIMARY KEY,
                account_id TEXT NOT NULL,
                user_id INTEGER NOT NULL,
                username TEXT,
                first_name TEXT,
                last_name TEXT,
                ai_active INTEGER DEFAULT 0,
                ai_stopped INTEGER DEFAULT 0,
                campaign_id TEXT,
                unread_count INTEGER DEFAULT 0,
                last_message TEXT,
                last_message_at TEXT,
                FOREIGN KEY (account_id) REFERENCES accounts(id)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                chat_id TEXT NOT NULL,
                role TEXT NOT NULL,
                text TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                is_read INTEGER DEFAULT 0,
                tg_message_id INTEGER,
                FOREIGN KEY (chat_id) REFERENCES chats(id)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS parsed_users (
                id TEXT PRIMARY KEY,
                chat_link TEXT NOT NULL,
                user_id INTEGER NOT NULL,
                username TEXT,
                first_name TEXT,
                last_name TEXT,
                is_bot INTEGER DEFAULT 0,
                last_seen TEXT,
                parsed_at TEXT,
                UNIQUE(chat_link, user_id)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        """)
        # Default settings
        await db.execute("""
            INSERT OR IGNORE INTO settings (key, value) VALUES
                ('openai_api_key', ''),
                ('openai_base_url', 'https://api.openai.com/v1'),
                ('default_model', 'gpt-4o-mini'),
                ('backend_url', 'http://localhost:8765'),
                ('notifications_enabled', '1')
        """)
        await db.commit()
