"""
End-to-end test script for the Real-Time WebSocket Chat module.
Tests: REST conversation creation, message history, security authorization checks,
       XSS sanitization, and WebSocket real-time bidirectional messaging.
"""
import requests
import json
import sys
import asyncio
import pymysql
from dotenv import dotenv_values

try:
    import websockets
except ImportError:
    websockets = None

BASE_HTTP = "http://127.0.0.1:8000"
BASE_WS = "ws://127.0.0.1:8000"

errors = []
passed = 0


def test(name, response, expected_status=200):
    global passed
    if response.status_code == expected_status:
        passed += 1
        print(f"  PASS  {name} ({response.status_code})")
        return True
    else:
        errors.append(f"  FAIL  {name}: expected {expected_status}, got {response.status_code} — {response.text[:200]}")
        print(errors[-1])
        return False


def clean_test_data():
    env = dotenv_values(".env")
    conn = pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )
    try:
        with conn.cursor() as cur:
            phones = ('9400000001', '9400000002', '9400000003')
            cur.execute("SELECT id FROM users WHERE phone IN (%s, %s, %s)", phones)
            user_ids = [row[0] for row in cur.fetchall()]
            if user_ids:
                placeholders = ",".join(["%s"] * len(user_ids))
                cur.execute(f"DELETE FROM message_attachments WHERE uploaded_by IN ({placeholders})", user_ids)
                cur.execute(f"DELETE FROM messages WHERE sender_id IN ({placeholders})", user_ids)
                cur.execute(f"DELETE FROM conversation_participants WHERE user_id IN ({placeholders})", user_ids)
                cur.execute(f"DELETE FROM conversations WHERE created_by IN ({placeholders})", user_ids)
                cur.execute("DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE phone IN (%s, %s, %s))", phones)
                cur.execute("DELETE FROM users WHERE phone IN (%s, %s, %s)", phones)
            cur.execute("DELETE FROM otp_verifications WHERE phone IN (%s, %s, %s)", phones)
        conn.commit()
    finally:
        conn.close()


def verify_users_in_db(phones: list):
    env = dotenv_values(".env")
    conn = pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )
    try:
        with conn.cursor() as cur:
            for phone in phones:
                cur.execute("UPDATE users SET is_verified = 1 WHERE phone = %s", (phone,))
        conn.commit()
    finally:
        conn.close()


print("=" * 60)
print("REAL-TIME WEBSOCKET CHAT MODULE — END-TO-END TESTS")
print("=" * 60)

clean_test_data()

# ── Step 1: Register and Auth 3 Test Users ──────────────────────────────────
print("\n--- Step 1: Setup Test Users ---")
user1_data = {
    "first_name": "Raju",
    "last_name": "Farmer",
    "phone": "9400000001",
    "email": "chat_user1@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "FARMER",
}
user2_data = {
    "first_name": "Suresh",
    "last_name": "Buyer",
    "phone": "9400000002",
    "email": "chat_user2@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "FARMER",
}
user3_data = {
    "first_name": "Outsider",
    "last_name": "Hacker",
    "phone": "9400000003",
    "email": "chat_user3@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "FARMER",
}

r = requests.post(f"{BASE_HTTP}/api/v1/auth/register", json=user1_data)
test("Register Chat User 1 (Farmer)", r, 201)
r = requests.post(f"{BASE_HTTP}/api/v1/auth/register", json=user2_data)
test("Register Chat User 2 (Buyer)", r, 201)
r = requests.post(f"{BASE_HTTP}/api/v1/auth/register", json=user3_data)
test("Register Chat User 3 (Outsider)", r, 201)

verify_users_in_db(["9400000001", "9400000002", "9400000003"])

# Logins
r = requests.post(f"{BASE_HTTP}/api/v1/auth/login/password", json={"phone": "9400000001", "password": "Password123"})
test("Login User 1", r)
token1 = r.json()["access_token"]
h1 = {"Authorization": f"Bearer {token1}", "Content-Type": "application/json"}

r = requests.post(f"{BASE_HTTP}/api/v1/auth/login/password", json={"phone": "9400000002", "password": "Password123"})
test("Login User 2", r)
token2 = r.json()["access_token"]
h2 = {"Authorization": f"Bearer {token2}", "Content-Type": "application/json"}

r = requests.post(f"{BASE_HTTP}/api/v1/auth/login/password", json={"phone": "9400000003", "password": "Password123"})
test("Login User 3", r)
token3 = r.json()["access_token"]
h3 = {"Authorization": f"Bearer {token3}", "Content-Type": "application/json"}

u1_id = requests.get(f"{BASE_HTTP}/api/v1/auth/me", headers=h1).json()["id"]
u2_id = requests.get(f"{BASE_HTTP}/api/v1/auth/me", headers=h2).json()["id"]
u3_id = requests.get(f"{BASE_HTTP}/api/v1/auth/me", headers=h3).json()["id"]
print(f"       User 1 ID: {u1_id}")
print(f"       User 2 ID: {u2_id}")
print(f"       User 3 ID: {u3_id}")

# ── Step 2: REST Direct Conversation Creation ─────────────────────────────────
print("\n--- Step 2: Direct Conversation Management ---")
conv_id = None

# Self chat should fail
r = requests.post(f"{BASE_HTTP}/api/v1/chat/direct", json={"target_user_id": u1_id}, headers=h1)
test("Prevent self-chat creation (should fail 400)", r, 400)

# Create 1-on-1 direct conversation between User 1 and User 2
r = requests.post(
    f"{BASE_HTTP}/api/v1/chat/direct",
    json={"target_user_id": u2_id, "initial_message": "Hello Buyer, welcome to AgriConnect!"},
    headers=h1
)
if test("Create 1-on-1 direct conversation", r, 201):
    conv_data = r.json()
    conv_id = conv_data["conversation_id"]
    print(f"       Created Conversation #{conv_id} with initial message")

# Idempotency test: Opening direct chat again returns same conversation ID
r = requests.post(f"{BASE_HTTP}/api/v1/chat/direct", json={"target_user_id": u2_id}, headers=h1)
if test("Retrieve existing direct conversation", r, 201):
    if r.json()["conversation_id"] != conv_id:
        errors.append("  FAIL  Expected same conversation_id on idempotent call")

# ── Step 3: REST Message Operations & Security ────────────────────────────────
print("\n--- Step 3: REST Message Sending, History & Security ---")
if conv_id:
    # User 2 sends REST message
    msg_payload = {"message_text": "Hi Farmer! I am interested in buying Wheat.", "message_type": "TEXT"}
    r = requests.post(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/messages", json=msg_payload, headers=h2)
    test("Send message via REST (User 2)", r, 201)

    # Security XSS Test: Send script tag and verify it gets sanitized
    xss_payload = {"message_text": "<script>alert('xss')</script>Can I visit your farm?", "message_type": "TEXT"}
    r = requests.post(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/messages", json=xss_payload, headers=h2)
    if test("Send message with HTML/XSS content", r, 201):
        sanitized_text = r.json()["message_text"]
        print(f"       Sanitized text: '{sanitized_text}'")
        if "<script>" in sanitized_text:
            errors.append("  FAIL  XSS payload was not sanitized!")

    # Fetch history as User 1
    r = requests.get(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/messages", headers=h1)
    if test("Fetch message history (Participant User 1)", r, 200):
        items = r.json()["items"]
        print(f"       Total messages in history: {len(items)}")

    # Security IDOR Test: User 3 (outsider) attempts to read history
    r = requests.get(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/messages", headers=h3)
    test("Unauthorized user fetch history (should fail 403)", r, 403)

    # Security IDOR Test: User 3 attempts to post message
    r = requests.post(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/messages", json=msg_payload, headers=h3)
    test("Unauthorized user send message (should fail 403)", r, 403)

# ── Step 4: List Conversations & Read Receipts ────────────────────────────────
print("\n--- Step 4: List Conversations & Read Receipts ---")
r = requests.get(f"{BASE_HTTP}/api/v1/chat/conversations", headers=h2)
if test("List conversations for User 2", r, 200):
    convs = r.json()["items"]
    print(f"       User 2 active conversation count: {len(convs)}")

r = requests.post(f"{BASE_HTTP}/api/v1/chat/conversations/{conv_id}/read", headers=h1)
test("Mark conversation as read (User 1)", r, 200)

# ── Step 5: WebSocket Real-Time End-to-End Tests ──────────────────────────────
print("\n--- Step 5: Real-Time WebSocket Messaging & Security ---")

async def run_websocket_tests():
    global passed
    if not websockets or not conv_id:
        print("       [SKIP] websockets library not available or conv_id missing")
        return

    # Security Check 1: Reject missing token
    try:
        async with websockets.connect(f"{BASE_WS}/api/v1/ws/chat/{conv_id}") as ws:
            pass
        errors.append("  FAIL  Expected WS rejection for missing token")
    except Exception as e:
        passed += 1
        print("  PASS  Reject WebSocket connection with missing token")

    # Security Check 2: Reject unauthorized participant (User 3)
    try:
        async with websockets.connect(f"{BASE_WS}/api/v1/ws/chat/{conv_id}?token={token3}") as ws:
            await ws.recv()
        errors.append("  FAIL  Expected WS rejection for unauthorized participant User 3")
    except Exception as e:
        passed += 1
        print("  PASS  Reject unauthorized user from joining WebSocket room (4003 Forbidden)")

    # Real-Time Messaging & Broadcast test between User 1 & User 2
    try:
        url1 = f"{BASE_WS}/api/v1/ws/chat/{conv_id}?token={token1}"
        url2 = f"{BASE_WS}/api/v1/ws/chat/{conv_id}?token={token2}"

        async with websockets.connect(url1) as ws1, websockets.connect(url2) as ws2:
            passed += 1
            print("  PASS  User 1 & User 2 connected to WebSocket chat room")

            # 1. Send WebSocket Chat Message from User 1
            chat_payload = {
                "type": "chat_message",
                "message_text": "Hello User 2 via WebSocket real-time connection!"
            }
            await ws1.send(json.dumps(chat_payload))

            # User 1 receives echo broadcast
            raw_data1 = await asyncio.wait_for(ws1.recv(), timeout=5.0)
            data1 = json.loads(raw_data1)

            # User 2 receives broadcast
            raw_data2 = await asyncio.wait_for(ws2.recv(), timeout=5.0)
            data2 = json.loads(raw_data2)

            if data2.get("type") == "chat_message" and data2.get("sender_id") == u1_id:
                passed += 1
                print(f"  PASS  User 2 received real-time chat message: '{data2['message']['message_text']}'")
            else:
                errors.append(f"  FAIL  User 2 received unexpected payload: {data2}")

            # 2. Typing Indicator from User 2
            typing_payload = {"type": "typing", "is_typing": True}
            await ws2.send(json.dumps(typing_payload))

            # User 1 receives typing event
            raw_data = await asyncio.wait_for(ws1.recv(), timeout=5.0)
            data = json.loads(raw_data)
            if data.get("type") == "user_typing" and data.get("sender_id") == u2_id and data.get("is_typing") is True:
                passed += 1
                print("  PASS  User 1 received real-time typing indicator from User 2")
            else:
                errors.append(f"  FAIL  User 1 received unexpected typing payload: {data}")

            # 3. Ping/Pong Heartbeat Test
            await ws1.send(json.dumps({"type": "ping"}))
            raw_data = await asyncio.wait_for(ws1.recv(), timeout=5.0)
            data = json.loads(raw_data)
            if data.get("type") == "pong":
                passed += 1
                print("  PASS  WebSocket Ping/Pong heartbeat response verified")
            else:
                errors.append(f"  FAIL  Expected pong, got {data}")

    except Exception as ws_err:
        errors.append(f"  FAIL  WebSocket test error: {ws_err}")

# Run async WebSocket tests
asyncio.run(run_websocket_tests())

clean_test_data()

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print(f"RESULTS: {passed} passed, {len(errors)} failed")
if errors:
    print("\nFailed tests:")
    for e in errors:
        print(e)
    sys.exit(1)
else:
    print("ALL REAL-TIME CHAT TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
print("=" * 60)
