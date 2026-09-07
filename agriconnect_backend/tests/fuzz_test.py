"""
AgriConnect API Security Fuzz Testing Engine
============================================
A non-destructive HTTP-level robustness and fuzz-testing suite for FastAPI.
Simulates boundary conditions, malformed JSON, SQLi/XSS syntax probes,
type confusion, Unicode anomalies, header tampering, and query/path fuzzing.

All requests are transmitted exclusively via HTTP/REST (no direct database connection).
Flags any 5xx response as an unhandled server exception / vulnerability.
Outputs full telemetry and audit findings to `fuzz_report.json`.

Usage:
  Direct CLI:
    python tests/fuzz_test.py --url http://127.0.0.1:8000
  Pytest:
    pytest tests/fuzz_test.py -v
"""

import sys
import os
import time
import json
import uuid
import argparse
from typing import Any, Dict, List, Optional, Tuple
from dataclasses import dataclass, asdict, field

import requests
from faker import Faker

try:
    import pytest
except ImportError:
    pytest = None

fake = Faker()

# ── ANSI COLOR FORMATTING ─────────────────────────────────────────────────────
COLOR_RESET = "\033[0m"
COLOR_RED = "\033[91m"
COLOR_GREEN = "\033[92m"
COLOR_YELLOW = "\033[93m"
COLOR_CYAN = "\033[96m"
COLOR_BOLD = "\033[1m"


# ── DATA STRUCTURES ───────────────────────────────────────────────────────────

@dataclass
class FuzzResult:
    """Telemetry recorded for each fuzzing attempt."""
    test_id: str
    category: str
    target_endpoint: str
    method: str
    input_description: str
    status_code: Optional[int]
    response_time_ms: float
    response_preview: str
    is_5xx: bool
    is_slow: bool
    error_message: Optional[str] = None
    sent_payload: Optional[str] = None
    sent_headers: Optional[Dict[str, str]] = None


@dataclass
class FuzzSummary:
    """High-level summary of the fuzz testing session."""
    target_url: str
    start_time: str
    total_tests: int = 0
    passed_validations: int = 0
    server_errors_5xx: int = 0
    connection_errors: int = 0
    slow_responses: int = 0
    vulnerabilities: List[Dict[str, Any]] = field(default_factory=list)


# ── FUZZ TEST PAYLOAD GENERATOR ───────────────────────────────────────────────

class FuzzPayloads:
    """Curated collection of boundary, syntax anomaly, and fuzzing payloads."""

    # Non-destructive SQL syntax probes (strictly testing parameterization)
    SQL_INJECTION_PROBES = [
        "' OR '1'='1",
        "'' OR '1'='1' --",
        "1' OR 1=1 --",
        "' OR ''='",
        "admin' --",
        "1' AND 1=1 --",
        "1' AND 1=2 --",
        "') OR ('1'='1",
        "1; SELECT 1;",
        "' UNION SELECT NULL--",
        "' OR '1'='1' /*",
        "\\'; SELECT 1; --",
        "1' ORDER BY 1--",
    ]

    # Non-destructive XSS / HTML injection syntax probes
    XSS_PROBES = [
        "<script>alert(1)</script>",
        "\"><script>alert('XSS')</script>",
        "<img src=x onerror=alert(1)>",
        "<svg/onload=confirm(1)>",
        "javascript:alert(1)",
        "'\"><svg/onload=alert(String.fromCharCode(88,83,83))>",
        "<iframe src=\"javascript:alert(1)\">",
        "<<SCRIPT>alert('XSS');//<</SCRIPT>",
        "<body onload=alert(1)>",
        "<input autofocus onfocus=alert(1)>",
    ]

    # Boundary and anomaly strings
    BOUNDARY_STRINGS = [
        "",                             # Empty string
        " ",                            # Single whitespace
        "   \t\r\n   ",                 # Whitespace only with tabs and newlines
        "\x00",                         # Null byte
        "null",                         # String literal null
        "None",                         # Python None representation
        "undefined",                    # JS undefined representation
        "NaN",                          # Not a Number
        "Infinity",                     # Infinity
        "-Infinity",
        # Unicode / Emoji / RTL probes
        "🌾🚜🌾🚜 AgriConnect 🇮🇳 2026",
        "\u202E\u0000\uffff\ud83d\ude00",   # RTL override + null + high unicode
        "᚛᚛ᚑᚌᚐᚋ᚜᚜",                     # Ogham text
        "İıŞşĞğÇçÖöÜü",                 # Turkish case-folding anomalies
        "\u200B\u200C\u200D\uFEFF",     # Zero-width spaces and joiners
        # Long strings (Memory / Buffer boundaries)
        "A" * 1000,                     # 1K characters
        "B" * 10000,                    # 10K characters
        "C" * 50000,                    # 50K characters
        "D" * 100000,                   # 100K characters
    ]

    # Boundary numbers
    BOUNDARY_NUMBERS = [
        0,
        -1,
        1,
        2147483647,                     # 32-bit INT MAX
        2147483648,                     # 32-bit INT Overflow
        -2147483648,                    # 32-bit INT MIN
        9223372036854775807,            # 64-bit BIGINT MAX
        -9223372036854775808,           # 64-bit BIGINT MIN
        99999999999999999999999999999,  # Arbitrary precision overflow
        -0.00000000000000000001,
        1e308,                          # Large float
        -1e308,
    ]

    # Malformed raw JSON strings
    MALFORMED_JSON_BODIES = [
        ('{"unclosed": "brace"', "Unclosed JSON object"),
        ('{"trailing": "comma",}', "Trailing comma in JSON"),
        ('{key_without_quotes: 123}', "Unquoted key in JSON"),
        ('{\'single_quoted\': \'string\'}', "Single-quoted JSON"),
        ('{"numeric_overflow": 1e9999}', "Float overflow in raw JSON"),
        ('{"null_byte": "abc\x00def"}', "Null byte inside JSON string"),
        ('{"deep_nesting": ' + ('{"k":' * 60) + '1' + ('}' * 60) + '}', "Deeply nested JSON (60 levels)"),
        ('["array", "of", "values", 1, 2, 3, ]', "Trailing comma in JSON array"),
        ('true', "Top-level boolean instead of object"),
        ('12345', "Top-level integer instead of object"),
        ('""', "Top-level empty string instead of object"),
        ('[]', "Top-level empty array instead of object"),
        ('[' + ','.join(['"item"'] * 3000) + ']', "Massive JSON array (3k elements)"),
    ]

    # Type confusion values
    TYPE_CONFUSION_VALUES = [
        None,
        True,
        False,
        12345,
        -99.99,
        [],
        [1, "two", False],
        {},
        {"nested": "structure", "value": 42},
    ]


# ── CORE FUZZER ENGINE ────────────────────────────────────────────────────────

class APISecurityFuzzer:
    """
    Robustness and API Security Fuzzing Engine.
    Executes tests against target FastAPI endpoints and generates audit reports.
    """

    def __init__(self, base_url: str = "http://127.0.0.1:8000", timeout: float = 8.0):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()
        self.results: List[FuzzResult] = []
        self.summary = FuzzSummary(
            target_url=self.base_url,
            start_time=time.strftime("%Y-%m-%d %H:%M:%S")
        )
        self.auth_token: Optional[str] = None

    def _log_result(self, result: FuzzResult):
        """Record telemetry and print live console status."""
        self.results.append(result)
        self.summary.total_tests += 1

        if result.is_5xx:
            self.summary.server_errors_5xx += 1
            print(f"  {COLOR_RED}[5XX BUG FOUND]{COLOR_RESET} {result.method} {result.target_endpoint} -> {result.status_code} ({result.response_time_ms}ms) | {result.input_description}")
            self.summary.vulnerabilities.append({
                "test_id": result.test_id,
                "category": result.category,
                "endpoint": result.target_endpoint,
                "method": result.method,
                "status_code": result.status_code,
                "input_description": result.input_description,
                "sent_payload": result.sent_payload,
                "response_body": result.response_preview,
                "response_time_ms": result.response_time_ms,
            })
        elif result.error_message and "Connection" in result.error_message:
            self.summary.connection_errors += 1
            print(f"  {COLOR_YELLOW}[CONN ERR]{COLOR_RESET} {result.method} {result.target_endpoint} -> {result.error_message}")
        else:
            self.summary.passed_validations += 1

        if result.is_slow:
            self.summary.slow_responses += 1

    def send_request(
        self,
        method: str,
        endpoint: str,
        category: str,
        description: str,
        params: Optional[Dict[str, Any]] = None,
        json_data: Optional[Any] = None,
        data: Optional[Any] = None,
        headers: Optional[Dict[str, str]] = None,
    ) -> FuzzResult:
        """Executes a single HTTP probe with exception isolation and timing."""
        url = f"{self.base_url}{endpoint}"
        test_id = str(uuid.uuid4())[:8]
        req_headers = {
            "User-Agent": "AgriConnect-Security-Fuzzer/1.0",
            "Accept": "application/json",
        }
        if self.auth_token:
            req_headers["Authorization"] = f"Bearer {self.auth_token}"
        if headers:
            req_headers.update(headers)

        payload_repr = None
        if json_data is not None:
            try:
                payload_repr = json.dumps(json_data)[:400]
            except Exception:
                payload_repr = str(json_data)[:400]
        elif data is not None:
            payload_repr = str(data)[:400]

        start = time.perf_counter()
        status_code = None
        response_preview = ""
        error_msg = None

        try:
            resp = self.session.request(
                method=method,
                url=url,
                params=params,
                json=json_data if data is None else None,
                data=data if data is not None else None,
                headers=req_headers,
                timeout=self.timeout,
                allow_redirects=False,
            )
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            status_code = resp.status_code
            response_preview = resp.text[:300]
        except requests.exceptions.Timeout:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            error_msg = "Request timed out"
        except requests.exceptions.ConnectionError as e:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            error_msg = f"Connection error: {str(e)[:100]}"
        except Exception as e:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            error_msg = f"Unexpected error: {str(e)[:100]}"

        is_5xx = status_code is not None and (500 <= status_code <= 599)
        is_slow = duration_ms > 2000.0

        result = FuzzResult(
            test_id=test_id,
            category=category,
            target_endpoint=endpoint,
            method=method.upper(),
            input_description=description,
            status_code=status_code,
            response_time_ms=duration_ms,
            response_preview=response_preview,
            is_5xx=is_5xx,
            is_slow=is_slow,
            error_message=error_msg,
            sent_payload=payload_repr,
            sent_headers={k: v for k, v in req_headers.items() if k != "Authorization"},
        )
        self._log_result(result)
        return result

    # ── MODULE 1: HEALTH & CANARY VERIFICATION ────────────────────────────────

    def fuzz_health_and_root(self):
        """Verifies root and health endpoints under varied HTTP methods and query noise."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 1: Base & Health Check Endpoints ==={COLOR_RESET}")
        endpoints = ["/", "/health", "/api/v1/health"]

        for ep in endpoints:
            # Baseline GET
            self.send_request("GET", ep, "Baseline", "Baseline GET request")
            # Unexpected HTTP verbs
            for method in ["POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]:
                self.send_request(method, ep, "HTTP Method Fuzzing", f"Unexpected method {method}")
            # Fuzz query parameters on health checks
            for probe in FuzzPayloads.SQL_INJECTION_PROBES[:3] + FuzzPayloads.XSS_PROBES[:3]:
                self.send_request("GET", ep, "Query Fuzzing", f"Query probe on health endpoint: {probe}", params={"status": probe, "debug": probe})

    # ── MODULE 2: AUTHENTICATION ENDPOINTS (MALFORMED, TYPES, MISSING) ─────────

    def fuzz_auth_endpoints(self):
        """Fuzzes registration, login, and OTP workflows with invalid schemas and boundary values."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 2: Authentication & Token Endpoints ==={COLOR_RESET}")

        # 1. Missing Required Fields
        valid_register = {
            "full_name": fake.name(),
            "phone": "9876543210",
            "password": "Password@123",
            "roles": ["FARMER"]
        }
        for field_name in valid_register.keys():
            incomplete = dict(valid_register)
            del incomplete[field_name]
            self.send_request(
                "POST", "/api/v1/auth/register", "Missing Field",
                f"Register payload missing required field '{field_name}'",
                json_data=incomplete
            )

        # 2. SQLi and XSS probes in authentication fields
        for probe in FuzzPayloads.SQL_INJECTION_PROBES:
            payload = {
                "phone": probe,
                "password": probe
            }
            self.send_request("POST", "/api/v1/auth/login", "SQLi Probing", f"SQLi probe in phone/password: {probe}", json_data=payload)

        for probe in FuzzPayloads.XSS_PROBES:
            payload = {
                "full_name": probe,
                "phone": "9876543210",
                "password": "Password@123",
                "roles": ["FARMER"]
            }
            self.send_request("POST", "/api/v1/auth/register", "XSS Probing", f"XSS probe in full_name: {probe}", json_data=payload)

        # 3. Boundary values & type confusion in OTP verification
        for probe in FuzzPayloads.BOUNDARY_STRINGS[:6]:
            self.send_request("POST", "/api/v1/auth/verify-otp", "Boundary Strings", f"OTP probe with '{repr(probe)}'", json_data={"phone": "9876543210", "otp_code": probe})

        for conf_val in FuzzPayloads.TYPE_CONFUSION_VALUES:
            self.send_request("POST", "/api/v1/auth/verify-otp", "Type Confusion", f"OTP with type {type(conf_val).__name__}", json_data={"phone": "9876543210", "otp_code": conf_val})

        # 4. Long string stress test on password and refresh token
        for length in [10000, 50000]:
            big_str = "A" * length
            self.send_request("POST", "/api/v1/auth/login", "Buffer Boundary", f"Oversized password string ({length} chars)", json_data={"phone": "9876543210", "password": big_str})
            self.send_request("POST", "/api/v1/auth/refresh", "Buffer Boundary", f"Oversized refresh token ({length} chars)", json_data={"refresh_token": big_str})

    # ── MODULE 3: CHATBOT ENDPOINTS ───────────────────────────────────────────

    def fuzz_chatbot_endpoints(self):
        """Fuzzes AgriBot AI chatbot inputs (Unicode, long strings, injection probes)."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 3: AgriBot AI Chatbot Endpoints ==={COLOR_RESET}")

        # Baseline check
        self.send_request("GET", "/api/v1/chatbot/health", "Baseline", "Chatbot health check")
        self.send_request("GET", "/api/v1/chatbot/suggestions", "Baseline", "Chatbot suggestions")

        # Chat message boundary strings & Unicode
        for probe in FuzzPayloads.BOUNDARY_STRINGS:
            desc = f"Chat message with boundary value ({len(probe)} chars)" if len(probe) > 50 else f"Chat message with '{repr(probe)}'"
            self.send_request(
                "POST", "/api/v1/chatbot/chat", "Boundary / Unicode",
                desc,
                json_data={"message": probe, "user_id": "fuzz_user_1"}
            )

        # Chat message SQLi & XSS
        for probe in FuzzPayloads.SQL_INJECTION_PROBES[:6]:
            self.send_request("POST", "/api/v1/chatbot/chat", "SQLi Probing", f"Chatbot SQLi: {probe}", json_data={"message": probe, "user_id": "fuzz_user_1"})

        for probe in FuzzPayloads.XSS_PROBES[:6]:
            self.send_request("POST", "/api/v1/chatbot/chat", "XSS Probing", f"Chatbot XSS: {probe}", json_data={"message": probe, "user_id": "fuzz_user_1"})

        # Type confusion on user_id & message
        for val in FuzzPayloads.TYPE_CONFUSION_VALUES:
            self.send_request("POST", "/api/v1/chatbot/chat", "Type Confusion", f"Message as {type(val).__name__}", json_data={"message": val, "user_id": "fuzz_user_1"})
            self.send_request("POST", "/api/v1/chatbot/reset", "Type Confusion", f"Reset user_id as {type(val).__name__}", json_data={"user_id": val})

    # ── MODULE 4: QUERY PARAMETER FUZZING (MARKETPLACE, MANDI, WEATHER) ───────

    def fuzz_query_parameters(self):
        """Fuzzes query parameters on catalog, search, and advisory routes."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 4: Query Parameter Boundaries & Injections ==={COLOR_RESET}")

        endpoints = [
            "/api/v1/marketplace/products",
            "/api/v1/equipment/",
            "/api/v1/mandi/prices",
            "/api/v1/weather/current",
        ]

        # 1. Negative, zero, and boundary integers for pagination/limits
        for num in FuzzPayloads.BOUNDARY_NUMBERS:
            for ep in ["/api/v1/marketplace/products", "/api/v1/equipment/"]:
                self.send_request("GET", ep, "Boundary Numbers", f"Boundary page/limit: {num}", params={"page": num, "limit": num, "min_price": num, "max_price": num})

        # 2. SQLi and XSS in search, category, city filters
        for ep in endpoints:
            for probe in FuzzPayloads.SQL_INJECTION_PROBES[:4]:
                self.send_request("GET", ep, "Query SQLi", f"SQLi in query parameter: {probe}", params={"search": probe, "category": probe, "commodity": probe, "city": probe})

            for probe in FuzzPayloads.XSS_PROBES[:4]:
                self.send_request("GET", ep, "Query XSS", f"XSS in query parameter: {probe}", params={"search": probe, "category": probe, "state": probe})

        # 3. Type mismatch in query parameters (string where int expected)
        self.send_request("GET", "/api/v1/marketplace/products", "Type Confusion", "String passed to page and limit", params={"page": "not_an_int", "limit": "invalid"})
        self.send_request("GET", "/api/v1/weather/current", "Type Confusion", "String passed to lat and lon", params={"lat": "latitude_str", "lon": "longitude_str"})

    # ── MODULE 5: PATH PARAMETERS & TRAVERSAL ─────────────────────────────────

    def fuzz_path_parameters(self):
        """Fuzzes URL path segments for path traversal, overflow IDs, and special characters."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 5: Path Parameters & Traversal Probes ==={COLOR_RESET}")

        path_templates = [
            "/api/v1/equipment/{}",
            "/api/v1/marketplace/products/{}",
            "/api/v1/crop-calendar/stages/{}",
            "/api/v1/reviews/equipment/{}",
        ]

        probes = [
            "0",
            "-1",
            "99999999999999999999",
            "invalid-uuid-string",
            "..",
            "../",
            "..%2f..%2f..%2fetc%2fpasswd",
            "%2e%2e%2f",
            "%00",
            "' OR 1=1 --",
            "<script>alert(1)</script>",
            "🌾🚜",
            "A" * 500,
        ]

        for template in path_templates:
            for probe in probes:
                endpoint = template.format(probe)
                self.send_request("GET", endpoint, "Path Parameter Fuzzing", f"Path probe: {probe}")

    # ── MODULE 6: HEADERS, CONTENT-TYPE & AUTHENTICATION BYPASS ───────────────

    def fuzz_headers_and_content_types(self):
        """Tests server behavior against malformed headers, unknown Content-Types, and tamper headers."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 6: Headers & Content-Type Manipulation ==={COLOR_RESET}")

        target = "/api/v1/auth/login"
        valid_body = json.dumps({"phone": "9876543210", "password": "Password@123"})

        # 1. Content-Type Variations
        content_types = [
            "text/plain",
            "text/html",
            "application/xml",
            "application/x-www-form-urlencoded",
            "multipart/form-data; boundary=---------------------------974767299852498929531610575",
            "application/octet-stream",
            "",
            "application/json; charset=utf-7",
            "application/json; charset=invalid_charset",
            "application/json; q=0.9",
        ]
        for ct in content_types:
            self.send_request(
                "POST", target, "Content-Type Fuzzing",
                f"Content-Type: '{ct}'",
                data=valid_body,
                headers={"Content-Type": ct}
            )

        # 2. Authorization Header Tampering
        auth_headers = [
            "Bearer ",
            "Bearer invalid.jwt.token",
            "Bearer " + ("A" * 4000),
            "Basic YWRtaW46cGFzc3dvcmQ=",
            "Bearer \x00nullbyte",
            "Token 12345",
            "Bearer ' OR 1=1 --",
        ]
        for ah in auth_headers:
            self.send_request(
                "GET", "/api/v1/bookings/my", "Auth Header Fuzzing",
                f"Authorization: {ah[:40]}...",
                headers={"Authorization": ah}
            )

        # 3. Spoofed and oversized headers
        custom_headers = {
            "X-Forwarded-For": "127.0.0.1, 10.0.0.1, ' OR 1=1 --",
            "X-Original-URL": "/api/v1/admin/disputes",
            "X-Rewrite-URL": "/api/v1/admin/disputes",
            "User-Agent": "A" * 8000,
        }
        for h_name, h_val in custom_headers.items():
            self.send_request(
                "GET", "/api/v1/health", "Header Manipulation",
                f"Custom header {h_name}",
                headers={h_name: h_val}
            )

    # ── MODULE 7: RAW MALFORMED JSON TRANSPORTS ───────────────────────────────

    def fuzz_malformed_json_transports(self):
        """Sends raw syntactically corrupted JSON strings to JSON-consuming endpoints."""
        print(f"\n{COLOR_BOLD}=== Fuzzing Module 7: Malformed & Corrupted Raw JSON Payloads ==={COLOR_RESET}")

        targets = [
            ("/api/v1/auth/login", "POST"),
            ("/api/v1/chatbot/chat", "POST"),
            ("/api/v1/payments/create-order", "POST"),
        ]

        for ep, method in targets:
            for raw_json, desc in FuzzPayloads.MALFORMED_JSON_BODIES:
                self.send_request(
                    method, ep, "Malformed JSON",
                    f"{desc} to {ep}",
                    data=raw_json,
                    headers={"Content-Type": "application/json"}
                )

    # ── MASTER RUNNER ─────────────────────────────────────────────────────────

    def run_all_modules(self):
        """Executes the complete end-to-end fuzzing battery."""
        print(f"{COLOR_BOLD}==============================================================={COLOR_RESET}")
        print(f"{COLOR_CYAN}    AGRICONNECT API SECURITY & ROBUSTNESS FUZZING SUITE        {COLOR_RESET}")
        print(f"{COLOR_BOLD}==============================================================={COLOR_RESET}")
        print(f"Target Base URL: {self.base_url}")
        print(f"Start Time:      {self.summary.start_time}")
        print(f"Timeout:         {self.timeout}s per request\n")

        # Execute modules sequentially
        self.fuzz_health_and_root()
        self.fuzz_auth_endpoints()
        self.fuzz_chatbot_endpoints()
        self.fuzz_query_parameters()
        self.fuzz_path_parameters()
        self.fuzz_headers_and_content_types()
        self.fuzz_malformed_json_transports()

        self.print_summary()
        self.save_report()

    def print_summary(self):
        """Displays formatted audit summary table."""
        print(f"\n{COLOR_BOLD}==============================================================={COLOR_RESET}")
        print(f"{COLOR_BOLD}                 FUZZING AUDIT SUMMARY                         {COLOR_RESET}")
        print(f"{COLOR_BOLD}==============================================================={COLOR_RESET}")
        print(f"Total Probes Executed:     {self.summary.total_tests}")
        print(f"Handled Cleanly (2xx-4xx): {COLOR_GREEN}{self.summary.passed_validations}{COLOR_RESET}")
        print(f"Server Errors (5xx Bugs):  {COLOR_RED if self.summary.server_errors_5xx > 0 else COLOR_GREEN}{self.summary.server_errors_5xx}{COLOR_RESET}")
        print(f"Connection Errors:         {self.summary.connection_errors}")
        print(f"Slow Probes (>2000ms):     {COLOR_YELLOW if self.summary.slow_responses > 0 else COLOR_GREEN}{self.summary.slow_responses}{COLOR_RESET}")
        print(f"===============================================================")

        if self.summary.server_errors_5xx > 0:
            print(f"\n{COLOR_RED}[!] CRITICAL FINDINGS: The backend produced {self.summary.server_errors_5xx} unhandled 5xx exception(s):{COLOR_RESET}")
            for v in self.summary.vulnerabilities:
                print(f"  - [{v['status_code']}] {v['method']} {v['endpoint']} | {v['input_description']}")
                if v.get('sent_payload'):
                    print(f"    Payload: {v['sent_payload'][:120]}")
                print(f"    Response: {v['response_body'][:150]}")
        else:
            print(f"\n{COLOR_GREEN}[✓] AUDIT PASSED: Zero 5xx server crashes detected. Input sanitization and Pydantic validation handled all test probes.{COLOR_RESET}")

    def save_report(self, filepath: str = "fuzz_report.json"):
        """Saves detailed JSON audit report to disk."""
        report = {
            "summary": {
                "target_url": self.summary.target_url,
                "start_time": self.summary.start_time,
                "end_time": time.strftime("%Y-%m-%d %H:%M:%S"),
                "total_tests": self.summary.total_tests,
                "handled_cleanly_count": self.summary.passed_validations,
                "server_errors_5xx_count": self.summary.server_errors_5xx,
                "connection_errors_count": self.summary.connection_errors,
                "slow_responses_count": self.summary.slow_responses,
            },
            "critical_vulnerabilities": self.summary.vulnerabilities,
            "all_probes": [asdict(r) for r in self.results]
        }
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
        print(f"\n[+] Detailed fuzzing report written to: {COLOR_CYAN}{os.path.abspath(filepath)}{COLOR_RESET}\n")


# ── PYTEST INTEGRATION ────────────────────────────────────────────────────────

def test_api_security_fuzzing():
    """
    Pytest entrypoint. Runs a focused fuzzing battery and asserts zero 5xx crashes.
    """
    base_url = os.environ.get("API_BASE_URL", "http://127.0.0.1:8000")
    fuzzer = APISecurityFuzzer(base_url=base_url, timeout=5.0)

    # Check connectivity
    try:
        r = requests.get(f"{base_url}/health", timeout=2.0)
    except Exception:
        pytest.skip(f"API server not running at {base_url}. Start server before running fuzz test.")

    fuzzer.fuzz_health_and_root()
    fuzzer.fuzz_auth_endpoints()
    fuzzer.fuzz_chatbot_endpoints()
    fuzzer.fuzz_query_parameters()
    fuzzer.fuzz_path_parameters()
    fuzzer.fuzz_headers_and_content_types()
    fuzzer.fuzz_malformed_json_transports()
    fuzzer.save_report("fuzz_report.json")

    assert fuzzer.summary.server_errors_5xx == 0, (
        f"API fuzz testing detected {fuzzer.summary.server_errors_5xx} server crashes (5xx errors)! "
        f"Review fuzz_report.json for vulnerability details."
    )


# ── CLI ENTRYPOINT ────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriConnect API Security Fuzz Testing Tool")
    parser.add_argument("--url", default="http://127.0.0.1:8000", help="Target API Base URL (default: http://127.0.0.1:8000)")
    parser.add_argument("--output", default="fuzz_report.json", help="Path to write JSON fuzz report (default: fuzz_report.json)")
    parser.add_argument("--timeout", type=float, default=6.0, help="HTTP request timeout in seconds (default: 6.0)")
    args = parser.parse_args()

    fuzzer = APISecurityFuzzer(base_url=args.url, timeout=args.timeout)
    fuzzer.run_all_modules()
    if args.output != "fuzz_report.json":
        fuzzer.save_report(args.output)
