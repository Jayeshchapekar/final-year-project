# AgriConnect — Backend Setup Guide

## Tech Stack
- **Python 3.11+** + **FastAPI** — API framework
- **SQLAlchemy** — ORM (maps Python classes to your MySQL tables)
- **PyMySQL** — MySQL connector
- **JWT (python-jose)** — authentication tokens
- **Fast2SMS** — free OTP SMS for India
- **Cloudinary** — image uploads
- **Razorpay** — payments

---

## Step 1 — Clone & enter the folder
```bash
cd agriconnect_backend
```

## Step 2 — Create virtual environment
```bash
python -m venv venv

# Windows:
venv\Scripts\activate

# Mac/Linux:
source venv/bin/activate
```

## Step 3 — Install packages
```bash
pip install -r requirements.txt
```

## Step 4 — Set up environment variables
```bash
cp .env.example .env
# Now open .env and fill in your MySQL credentials and API keys
```

Your `.env` should have:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=agriconnect
SECRET_KEY=any_long_random_string
DEBUG=True
```

## Step 5 — Run the server
```bash
uvicorn main:app --reload
```

Open your browser at: **http://localhost:8000/docs**

You will see the Swagger UI — test all APIs from there!

---

## Project Structure
```
agriconnect_backend/
├── main.py                  ← app entry point, add routers here
├── requirements.txt         ← all packages
├── .env                     ← your secrets (never commit this!)
└── app/
    ├── api/                 ← route handlers (one file per module)
    │   └── auth.py          ← ✅ done
    ├── models/
    │   └── models.py        ← ✅ all SQLAlchemy models (all 30 tables)
    ├── schemas/
    │   └── auth.py          ← ✅ Pydantic request/response schemas
    ├── services/            ← business logic goes here
    ├── utils/
    │   ├── auth.py          ← ✅ JWT, password hashing, role guards
    │   └── otp.py           ← ✅ OTP generation & Fast2SMS integration
    └── core/
        ├── config.py        ← ✅ settings from .env
        └── database.py      ← ✅ MySQL connection
```

---

## Auth API Endpoints

| Method | URL | Description | Auth needed? |
|--------|-----|-------------|--------------|
| POST | /api/v1/auth/register | Create new account + send OTP | No |
| POST | /api/v1/auth/send-otp | Send OTP to phone | No |
| POST | /api/v1/auth/verify-otp | Verify OTP (after register) | No |
| POST | /api/v1/auth/login | Login with phone + OTP → get JWT | No |
| GET | /api/v1/auth/me | Get my profile | Yes (JWT) |

### Example: Register a farmer
```json
POST /api/v1/auth/register
{
  "first_name": "Raju",
  "last_name": "Patil",
  "email": "raju@example.com",
  "phone": "9876543210",
  "password": "secure123",
  "gender": "MALE",
  "role_code": "FARMER"
}
```

### Example: Login
```json
POST /api/v1/auth/send-otp
{ "phone": "9876543210" }

POST /api/v1/auth/login
{ "phone": "9876543210", "otp": "123456" }
```

---

## Modules to build next (in order)
1. `app/api/equipment.py` — equipment rental
2. `app/api/marketplace.py` — products, cart, orders
3. `app/api/payments.py` — Razorpay integration
4. `app/api/crops.py` — crop marketplace
5. `app/api/chat.py` — WebSocket chat
6. `app/api/weather.py` — OpenWeatherMap
7. `app/api/reviews.py` — ratings & reviews
8. `app/api/admin.py` — admin panel

For each module, ask AI:
> "Write the FastAPI routes for AgriConnect [module name] module using the SQLAlchemy models in models.py"
