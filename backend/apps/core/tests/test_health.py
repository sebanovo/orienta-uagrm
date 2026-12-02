from django.conf import settings
from django.test import TestCase


class HealthCheckTests(TestCase):
    def test_health_ok(self):
        response = self.client.get("/api/health/")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["status"], "ok")
        self.assertEqual(payload["service"], settings.SERVICE_NAME)
        self.assertEqual(payload["checks"]["database"]["status"], "ok")
        self.assertGreaterEqual(payload["checks"]["database"]["latency_ms"], 0)
        self.assertEqual(payload["checks"]["postgis"]["status"], "ok")
        self.assertTrue(payload["checks"]["postgis"]["version"])
        self.assertIn("timestamp", payload)

    def test_health_only_get(self):
        response = self.client.post("/api/health/")
        self.assertEqual(response.status_code, 405)
