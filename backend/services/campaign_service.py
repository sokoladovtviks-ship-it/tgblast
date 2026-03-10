"""
Campaign sending service with anti-ban scheduler.
Handles message queue, delays, and account rotation.
"""
import asyncio
import logging
import random
import json
import uuid
from datetime import datetime
from typing import Optional
from .telegram_service import account_manager, apply_spintax
from ..models.database import get_db

logger = logging.getLogger(__name__)


class CampaignScheduler:
    """Manages campaign execution with anti-ban logic."""

    def __init__(self):
        self._running_tasks: dict[str, asyncio.Task] = {}
        self._stop_events: dict[str, asyncio.Event] = {}

    async def start_campaign(self, campaign_id: str):
        """Start a campaign in background."""
        if campaign_id in self._running_tasks:
            return

        stop_event = asyncio.Event()
        self._stop_events[campaign_id] = stop_event
        task = asyncio.create_task(self._run_campaign(campaign_id, stop_event))
        self._running_tasks[campaign_id] = task
        logger.info(f"Campaign {campaign_id} started")

    async def pause_campaign(self, campaign_id: str):
        """Pause a running campaign."""
        if campaign_id in self._stop_events:
            self._stop_events[campaign_id].set()
        if campaign_id in self._running_tasks:
            self._running_tasks[campaign_id].cancel()
            del self._running_tasks[campaign_id]
        async with get_db() as db:
            await db.execute(
                "UPDATE campaigns SET status='paused' WHERE id=?", (campaign_id,)
            )
            await db.commit()

    async def stop_campaign(self, campaign_id: str):
        """Stop a campaign completely."""
        await self.pause_campaign(campaign_id)
        async with get_db() as db:
            await db.execute(
                "UPDATE campaigns SET status='idle' WHERE id=?", (campaign_id,)
            )
            await db.commit()

    async def _run_campaign(self, campaign_id: str, stop_event: asyncio.Event):
        """Main campaign execution loop."""
        try:
            async with get_db() as db:
                row = await db.execute(
                    "SELECT * FROM campaigns WHERE id=?", (campaign_id,)
                )
                campaign = dict(await row.fetchone())

            account_ids = json.loads(campaign["account_ids"])
            target_chats = json.loads(campaign["target_chats"])
            delay_min = campaign["delay_min"]
            delay_max = campaign["delay_max"]
            daily_limit = campaign["daily_limit_per_account"]

            # Step 1: Parse target users from chats
            all_targets = await self._collect_targets(account_ids, target_chats)
            if not all_targets:
                logger.warning(f"No targets found for campaign {campaign_id}")
                return

            # Update total targets
            async with get_db() as db:
                await db.execute(
                    "UPDATE campaigns SET total_targets=?, status='running', started_at=? WHERE id=?",
                    (len(all_targets), datetime.now().isoformat(), campaign_id)
                )
                await db.commit()

            # Step 2: Send messages with anti-ban delays
            sent_per_account: dict[str, int] = {acc_id: 0 for acc_id in account_ids}
            account_index = 0

            for target in all_targets:
                if stop_event.is_set():
                    break

                # Rotate accounts
                attempts = 0
                while attempts < len(account_ids):
                    acc_id = account_ids[account_index % len(account_ids)]
                    account_index += 1
                    attempts += 1

                    if sent_per_account.get(acc_id, 0) >= daily_limit:
                        continue

                    # Check account status
                    async with get_db() as db:
                        row = await db.execute(
                            "SELECT status FROM accounts WHERE id=?", (acc_id,)
                        )
                        acc = await row.fetchone()
                        if not acc or acc["status"] not in ("active", "warming"):
                            continue

                    # Apply spintax to message
                    text = apply_spintax(campaign["message_template"])
                    if target.get("first_name"):
                        text = text.replace("{name}", target["first_name"])
                        text = text.replace("{{name}}", target["first_name"])

                    # Send message
                    result = await account_manager.send_message(
                        acc_id, target["user_id"], text
                    )

                    if result["success"]:
                        sent_per_account[acc_id] = sent_per_account.get(acc_id, 0) + 1

                        # Update stats
                        async with get_db() as db:
                            await db.execute(
                                "UPDATE campaigns SET sent_count=sent_count+1 WHERE id=?",
                                (campaign_id,)
                            )
                            await db.execute(
                                "UPDATE accounts SET sent_today=sent_today+1 WHERE id=?",
                                (acc_id,)
                            )

                            # Create chat record for AI follow-up
                            if campaign.get("ai_enabled"):
                                chat_id = str(uuid.uuid4())
                                await db.execute("""
                                    INSERT OR IGNORE INTO chats
                                    (id, account_id, user_id, username, first_name, ai_active, campaign_id, last_message, last_message_at)
                                    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
                                """, (
                                    chat_id, acc_id, target["user_id"],
                                    target.get("username"), target.get("first_name"),
                                    campaign_id, text[:100], datetime.now().strftime("%H:%M")
                                ))
                                msg_id = str(uuid.uuid4())
                                await db.execute("""
                                    INSERT INTO messages (id, chat_id, role, text, timestamp)
                                    VALUES (?, ?, 'outgoing', ?, ?)
                                """, (msg_id, chat_id, text, datetime.now().strftime("%H:%M")))

                            await db.commit()

                        # Anti-ban delay: random interval between min and max
                        delay = random.uniform(delay_min, delay_max)

                        # Extra jitter: occasionally add longer pause
                        if random.random() < 0.1:  # 10% chance of longer pause
                            delay += random.uniform(30, 90)

                        logger.info(f"Sent to {target.get('username', target['user_id'])}, waiting {delay:.0f}s")

                        # Wait with stop check
                        try:
                            await asyncio.wait_for(stop_event.wait(), timeout=delay)
                            break  # Stop event set
                        except asyncio.TimeoutError:
                            pass  # Normal delay elapsed
                        break

                    elif "flood_wait" in result:
                        # FloodWait — pause this account
                        wait_time = result["flood_wait"]
                        logger.warning(f"FloodWait {wait_time}s for account {acc_id}")
                        async with get_db() as db:
                            await db.execute(
                                "UPDATE accounts SET status='spamblock' WHERE id=?", (acc_id,)
                            )
                            await db.commit()
                        continue

                    elif "PeerFlood" in result.get("error", ""):
                        async with get_db() as db:
                            await db.execute(
                                "UPDATE accounts SET status='spamblock' WHERE id=?", (acc_id,)
                            )
                            await db.commit()
                        continue

            # Campaign finished
            async with get_db() as db:
                await db.execute(
                    "UPDATE campaigns SET status='finished', finished_at=? WHERE id=?",
                    (datetime.now().isoformat(), campaign_id)
                )
                await db.commit()
            logger.info(f"Campaign {campaign_id} finished")

        except asyncio.CancelledError:
            logger.info(f"Campaign {campaign_id} cancelled")
        except Exception as e:
            logger.error(f"Campaign {campaign_id} error: {e}", exc_info=True)
            async with get_db() as db:
                await db.execute(
                    "UPDATE campaigns SET status='error' WHERE id=?", (campaign_id,)
                )
                await db.commit()
        finally:
            self._running_tasks.pop(campaign_id, None)
            self._stop_events.pop(campaign_id, None)

    async def _collect_targets(self, account_ids: list, target_chats: list) -> list:
        """Collect unique users from target chats."""
        all_users = {}
        for chat_link in target_chats:
            for acc_id in account_ids:
                members = await account_manager.parse_chat_members(acc_id, chat_link)
                for m in members:
                    if m["user_id"] not in all_users:
                        all_users[m["user_id"]] = m
                if members:
                    break  # Got members from first available account
        return list(all_users.values())


# Global instance
campaign_scheduler = CampaignScheduler()
