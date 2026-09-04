"""
Integration and Unit Tests for AgriBot ML Intent Chatbot.
"""
import unittest
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app
import app.chatbot.app as chatbot_engine


class TestAgriBotIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_chatbot_health(self):
        res = self.client.get("/api/v1/chatbot/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ready")
        self.assertTrue(data["model_loaded"])

    def test_chatbot_suggestions(self):
        res = self.client.get("/api/v1/chatbot/suggestions")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("suggestions", data)
        self.assertGreater(len(data["suggestions"]), 0)

    def test_chatbot_greeting_intent(self):
        res = self.client.post("/api/v1/chatbot/chat", json={
            "message": "Namaste",
            "user_id": "test_farmer_1"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["intent"], "greeting")
        self.assertIn("Namaste", data["reply"])

    def test_chatbot_check_price_intent(self):
        res = self.client.post("/api/v1/chatbot/chat", json={
            "message": "Rotavator ka price kya hai?",
            "user_id": "test_farmer_2"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["intent"], "check_price")
        self.assertGreater(data["confidence"], 0.5)

    def test_chatbot_reset_session(self):
        res = self.client.post("/api/v1/chatbot/reset", json={
            "user_id": "test_farmer_1"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ok")


if __name__ == "__main__":
    unittest.main()
