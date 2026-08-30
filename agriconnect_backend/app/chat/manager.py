"""
WebSocket Connection Manager for AgriConnect Chat.
Manages active WebSocket connections by conversation room and user ID.
"""
import logging
from typing import Dict, Set
from fastapi import WebSocket, status

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        # Maps conversation_id -> { user_id: WebSocket }
        self._rooms: Dict[int, Dict[str, WebSocket]] = {}

    async def connect(self, conversation_id: int, user_id: str, websocket: WebSocket) -> None:
        """Accept connection and add to active conversation room."""
        await websocket.accept()
        if conversation_id not in self._rooms:
            self._rooms[conversation_id] = {}
        self._rooms[conversation_id][user_id] = websocket
        logger.info(f"User {user_id} connected to WebSocket room {conversation_id}")

    def disconnect(self, conversation_id: int, user_id: str) -> None:
        """Remove user's websocket connection from room."""
        if conversation_id in self._rooms:
            if user_id in self._rooms[conversation_id]:
                del self._rooms[conversation_id][user_id]
                logger.info(f"User {user_id} disconnected from WebSocket room {conversation_id}")
            if not self._rooms[conversation_id]:
                del self._rooms[conversation_id]

    async def broadcast_to_conversation(
        self,
        conversation_id: int,
        payload: dict,
        exclude_user_id: str = None,
    ) -> None:
        """Broadcast JSON payload to all active sockets in the conversation room."""
        if conversation_id not in self._rooms:
            return

        stale_users: Set[str] = set()

        for uid, socket in list(self._rooms[conversation_id].items()):
            if exclude_user_id and uid == exclude_user_id:
                continue
            try:
                await socket.send_json(payload)
            except Exception as e:
                logger.warning(f"Failed to send to user {uid} in room {conversation_id}: {e}")
                stale_users.add(uid)

        # Cleanup any broken socket connections
        for uid in stale_users:
            self.disconnect(conversation_id, uid)

    async def send_personal_message(
        self,
        conversation_id: int,
        user_id: str,
        payload: dict,
    ) -> None:
        """Send JSON payload to a specific user in a conversation room."""
        if conversation_id in self._rooms and user_id in self._rooms[conversation_id]:
            try:
                await self._rooms[conversation_id][user_id].send_json(payload)
            except Exception as e:
                logger.warning(f"Failed personal send to user {user_id}: {e}")
                self.disconnect(conversation_id, user_id)

    def is_user_connected(self, conversation_id: int, user_id: str) -> bool:
        """Check if user currently has an active websocket connection in the room."""
        return conversation_id in self._rooms and user_id in self._rooms[conversation_id]


# Global singleton instance
manager = ConnectionManager()
