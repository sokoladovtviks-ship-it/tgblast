"""
Telegram account management service using Telethon.
Handles account connections, proxy setup, and message sending.
"""
import asyncio
import logging
import random
import re
import json
from typing import Optional
from telethon import TelegramClient, events
from telethon.sessions import StringSession
from telethon.errors import (
    FloodWaitError, UserPrivacyRestrictedError, PeerFloodError,
    ChatWriteForbiddenError, UserBannedInChannelError, SessionPasswordNeededError,
    PhoneCodeInvalidError, PhoneCodeExpiredError
)
from telethon.tl.functions.messages import SendMessageRequest
from telethon.tl.functions.channels import GetParticipantsRequest
from telethon.tl.types import ChannelParticipantsSearch, InputChannel
from python_socks.async_.asyncio import Proxy

logger = logging.getLogger(__name__)

# Telegram API credentials (public test credentials — replace with your own)
API_ID = 2040
API_HASH = "b18441a1ff607e10a989891a5462e627"


def build_proxy(proxy_data: dict) -> Optional[dict]:
    """Build Telethon-compatible proxy dict from proxy record."""
    if not proxy_data:
        return None
    ptype = proxy_data.get("type", "socks5").lower()
    proxy_type_map = {"socks5": 2, "socks4": 1, "http": 3}
    return {
        "proxy_type": proxy_type_map.get(ptype, 2),
        "addr": proxy_data["host"],
        "port": int(proxy_data["port"]),
        "username": proxy_data.get("username"),
        "password": proxy_data.get("password"),
        "rdns": True,
    }


class AccountManager:
    """Manages Telethon client instances for multiple accounts."""

    def __init__(self):
        self._clients: dict[str, TelegramClient] = {}
        self._locks: dict[str, asyncio.Lock] = {}
        self._message_handlers: list = []

    def add_message_handler(self, handler):
        self._message_handlers.append(handler)

    async def connect_account(self, account: dict, proxy_data: Optional[dict] = None) -> dict:
        """Connect a Telegram account. Returns status info."""
        account_id = account["id"]
        session_string = account.get("session_string") or ""
        proxy = build_proxy(proxy_data) if proxy_data else None

        client = TelegramClient(
            StringSession(session_string),
            API_ID,
            API_HASH,
            proxy=proxy,
            connection_retries=3,
            retry_delay=5,
        )

        try:
            await client.connect()
            if not await client.is_user_authorized():
                return {"status": "auth_required", "client": client}

            me = await client.get_me()
            session_str = client.session.save()

            # Register message handler
            @client.on(events.NewMessage(incoming=True))
            async def handle_incoming(event):
                for h in self._message_handlers:
                    await h(account_id, event)

            self._clients[account_id] = client
            self._locks[account_id] = asyncio.Lock()

            return {
                "status": "active",
                "session_string": session_str,
                "first_name": me.first_name,
                "last_name": me.last_name,
                "username": me.username,
            }
        except Exception as e:
            logger.error(f"Failed to connect account {account_id}: {e}")
            await client.disconnect()
            return {"status": "offline", "error": str(e)}

    async def send_code(self, phone: str, proxy_data: Optional[dict] = None) -> dict:
        """Send verification code to phone number."""
        proxy = build_proxy(proxy_data) if proxy_data else None
        client = TelegramClient(
            StringSession(),
            API_ID,
            API_HASH,
            proxy=proxy,
        )
        try:
            await client.connect()
            result = await client.send_code_request(phone)
            session_str = client.session.save()
            return {
                "success": True,
                "phone_code_hash": result.phone_code_hash,
                "session_string": session_str,
            }
        except Exception as e:
            await client.disconnect()
            return {"success": False, "error": str(e)}

    async def sign_in(self, phone: str, code: str, phone_code_hash: str,
                      session_string: str, proxy_data: Optional[dict] = None,
                      password: Optional[str] = None) -> dict:
        """Sign in with verification code. Supports 2FA password."""
        proxy = build_proxy(proxy_data) if proxy_data else None
        client = TelegramClient(
            StringSession(session_string),
            API_ID,
            API_HASH,
            proxy=proxy,
        )
        try:
            await client.connect()
            try:
                me = await client.sign_in(phone, code, phone_code_hash=phone_code_hash)
            except SessionPasswordNeededError:
                if password:
                    # 2FA password provided — sign in with it
                    me = await client.sign_in(password=password)
                else:
                    # Signal to frontend that 2FA is needed
                    session_str = client.session.save()
                    await client.disconnect()
                    return {
                        "success": False,
                        "needs_2fa": True,
                        "session_string": session_str,
                        "error": "Требуется пароль двухфакторной аутентификации"
                    }
            session_str = client.session.save()
            await client.disconnect()
            return {
                "success": True,
                "session_string": session_str,
                "first_name": me.first_name,
                "last_name": me.last_name,
                "username": me.username,
            }
        except PhoneCodeInvalidError:
            return {"success": False, "error": "Неверный код. Проверьте и попробуйте снова."}
        except PhoneCodeExpiredError:
            return {"success": False, "error": "Код истёк. Нажмите \"Отправить снова\"."}
        except Exception as e:
            return {"success": False, "error": str(e)}
        finally:
            if client.is_connected():
                await client.disconnect()

    async def validate_session(self, session_string: str, proxy_data: Optional[dict] = None) -> dict:
        """Validate an existing session string and extract account info."""
        proxy = build_proxy(proxy_data) if proxy_data else None
        client = TelegramClient(
            StringSession(session_string),
            API_ID,
            API_HASH,
            proxy=proxy,
            connection_retries=2,
            retry_delay=3,
        )
        try:
            await client.connect()
            if not await client.is_user_authorized():
                await client.disconnect()
                return {"success": False, "error": "Session string недействительна или истекла. Получите новую."}

            me = await client.get_me()
            session_str = client.session.save()
            await client.disconnect()

            # Get phone number
            phone = ""
            if me.phone:
                phone = f"+{me.phone}"

            return {
                "success": True,
                "session_string": session_str,
                "phone": phone,
                "first_name": me.first_name or "",
                "last_name": me.last_name or "",
                "username": me.username or "",
                "user_id": me.id,
            }
        except Exception as e:
            logger.error(f"validate_session error: {e}")
            return {"success": False, "error": f"Ошибка подключения: {str(e)}"}
        finally:
            if client.is_connected():
                await client.disconnect()

    async def send_message(self, account_id: str, user_id: int, text: str) -> dict:
        """Send a message to a user from the specified account."""
        client = self._clients.get(account_id)
        if not client or not client.is_connected():
            return {"success": False, "error": "Account not connected"}

        lock = self._locks.get(account_id, asyncio.Lock())
        async with lock:
            try:
                # Simulate typing delay for human-like behavior
                await client.action(user_id, "typing").__aenter__()
                typing_delay = random.uniform(1.5, 4.0)
                await asyncio.sleep(typing_delay)

                msg = await client.send_message(user_id, text)
                return {"success": True, "message_id": msg.id}
            except FloodWaitError as e:
                logger.warning(f"FloodWait for account {account_id}: {e.seconds}s")
                return {"success": False, "error": f"FloodWait: {e.seconds}s", "flood_wait": e.seconds}
            except PeerFloodError:
                return {"success": False, "error": "PeerFlood — аккаунт получил спам-блок"}
            except UserPrivacyRestrictedError:
                return {"success": False, "error": "Пользователь ограничил личные сообщения"}
            except Exception as e:
                return {"success": False, "error": str(e)}

    async def parse_chat_members(self, account_id: str, chat_link: str,
                                  limit: int = 1000) -> list[dict]:
        """Parse members from a Telegram chat/channel."""
        client = self._clients.get(account_id)
        if not client or not client.is_connected():
            return []

        try:
            entity = await client.get_entity(chat_link)
            participants = []
            offset = 0
            batch_size = 200

            while len(participants) < limit:
                result = await client(GetParticipantsRequest(
                    channel=entity,
                    filter=ChannelParticipantsSearch(""),
                    offset=offset,
                    limit=min(batch_size, limit - len(participants)),
                    hash=0,
                ))
                if not result.users:
                    break

                for user in result.users:
                    if user.bot:
                        continue
                    participants.append({
                        "user_id": user.id,
                        "username": user.username,
                        "first_name": user.first_name or "",
                        "last_name": user.last_name or "",
                        "is_bot": user.bot,
                    })

                offset += len(result.users)
                if len(result.users) < batch_size:
                    break

                # Anti-ban: small delay between batches
                await asyncio.sleep(random.uniform(0.5, 1.5))

            return participants
        except Exception as e:
            logger.error(f"Error parsing chat {chat_link}: {e}")
            return []

    async def check_proxy(self, proxy_data: dict) -> dict:
        """Check if a proxy is working by connecting to Telegram."""
        import time
        start = time.time()
        proxy = build_proxy(proxy_data)
        client = TelegramClient(StringSession(), API_ID, API_HASH, proxy=proxy)
        try:
            await asyncio.wait_for(client.connect(), timeout=10)
            ping = int((time.time() - start) * 1000)
            await client.disconnect()
            return {"status": "ok", "ping": ping}
        except asyncio.TimeoutError:
            return {"status": "error", "error": "Timeout"}
        except Exception as e:
            return {"status": "error", "error": str(e)}
        finally:
            if client.is_connected():
                await client.disconnect()

    async def disconnect_all(self):
        """Disconnect all active clients."""
        for client in self._clients.values():
            if client.is_connected():
                await client.disconnect()
        self._clients.clear()


def apply_spintax(text: str) -> str:
    """Apply spintax to generate unique message variants.
    Format: {option1|option2|option3}
    """
    pattern = re.compile(r'\{([^{}]+)\}')
    while pattern.search(text):
        text = pattern.sub(
            lambda m: random.choice(m.group(1).split('|')),
            text
        )
    return text


# Global instance
account_manager = AccountManager()
