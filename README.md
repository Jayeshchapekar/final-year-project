# 🌾 AgriConnect — Digital Agriculture Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111.0-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://mysql.com/)
[![Vitest](https://img.shields.io/badge/Vitest-269%20Passed-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![E2E Tests](https://img.shields.io/badge/E2E%20Tests-31%20Passed-success)](https://pytest.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **AgriConnect** is an enterprise-grade digital agriculture ecosystem integrating **Shared Farm Machinery Rental**, an **Agri-Input Marketplace**, **Razorpay Escrow Payments**, an **AI-Powered Crop Doctor**, **Phenology-Based Crop Calendar Scheduling**, **Live APMC Mandi Market Prices**, and a **Real-Time Governance Control Center**.

---

## 🏛️ System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer (React + Vite + TailwindCSS)"
        UI_Farmer["👨‍🌾 Farmer Portal"]
        UI_Owner["🚜 Equipment Owner Portal"]
        UI_Seller["🏪 Agri-Input Seller Portal"]
        UI_Admin["🛡️ Admin Governance Dashboard"]
    end

    subgraph "API Gateway & Security (FastAPI + JWT + RBAC)"
        AUTH["🔐 JWT & Phone OTP Auth"]
        NOTIF["🔔 Notification Event Dispatcher"]
        CHAT_WS["💬 WebSocket Chat Server"]
    end

    subgraph "Core Business Micro-Services"
        RENTAL["🚜 Equipment Rental & State Machine"]
        MARKET["🛒 E-Commerce Agri-Marketplace"]
        PAY["💳 Razorpay Payments, Escrow & GST Invoicing"]
        ADVISORY["🌿 AI Crop Doctor & Phenology Scheduler"]
        MANDI["📊 Live APMC Mandi & Weather Aggregator"]
    end

    subgraph "Database & External Cloud Providers"
        DB[("🗄️ MySQL Database (52 Tables)")]
        RAZOR["💳 Razorpay Payment Gateway"]
        CLOUDINARY["☁️ Cloudinary Media Storage"]
        OPENWEATHER["🌦️ OpenWeather Advisory API"]
    end

    UI_Farmer & UI_Owner & UI_Seller & UI_Admin --> AUTH
    AUTH --> CHAT_WS & NOTIF & RENTAL & MARKET & PAY & ADVISORY & MANDI
    RENTAL & MARKET & PAY & ADVISORY & MANDI --> DB
    PAY --> RAZOR
    ADVISORY --> CLOUDINARY
    MANDI --> OPENWEATHER
```

---

## ✨ Core Platform Modules

### 🚜 1. Shared Equipment Rental & Booking State Machine
- Dynamic rental pricing modes: **Per Hour**, **Per Day**, **Per Acre**, and **Per Trip**.
- Real-time conflict-free availability calendar.
- Comprehensive finite state machine: `PENDING` ➔ `CONFIRMED` ➔ `IN_PROGRESS` ➔ `COMPLETED` / `CANCELLED`.
- Full state change audit logging and role-based access control.

### 🛒 2. Agri-Input E-Commerce Marketplace
- Multi-category catalogue (Certified Seeds, Bio-Fertilizers, Crop Protection, Implements).
- Real-time stock reservation with auto-decrement on checkout.
- Multi-seller order splitting, delivery address management, and order tracking.

### 💳 3. Payments, Escrow & GST Invoicing
- **Razorpay Orders & HMAC-SHA256 Signature Verification**.
- Automated GST Tax Invoice generation (CGST, SGST breakdown, PDF/Printable view).
- In-platform settlement transactions and automated platform commission math (5%).
- User-driven refund request workflow with admin approval/rejection cycle.

### 🌿 4. AI Crop Doctor & Smart Crop Calendar
- Visual and symptom-based disease diagnosis engine for 10+ major Indian crops.
- Curated organic remedies, chemical treatments, and preventive agronomy guidelines.
- Dynamic phenology calendar auto-generating 12 stage-specific farm tasks with progress milestone tracking.

### 📊 5. Live APMC Mandi Rates & Weather Advisory
- Real-time commodity market prices across Indian states and districts with profit gain calculators.
- 5-day weather forecasting and agro-meteorological crop suitability scores.

### 🛡️ 6. Admin Governance & KYC Verification
- Real-time platform analytics (GMV, platform commission, user volume, disputes).
- Farmer/Owner/Seller KYC identity document verification (Aadhaar, PAN, Passbook, 7/12).
- Formal dispute resolution desk with refund and account penalty workflows.

---

## 🚀 Quickstart Guide

### Prerequisites
- **Node.js**: v18.0 or higher
- **Python**: v3.10 or higher
- **MySQL Server**: v8.0 or higher

---

### 1. Database Setup

```sql
-- Create database and import schema
CREATE DATABASE agriconnect;
USE agriconnect;
SOURCE agriconnect.sql;
```

---

### 2. Backend Setup (FastAPI)

```bash
cd agriconnect_backend

# Create & activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend development server
uvicorn main:app --reload --port 8000
```
- **API Documentation (Swagger UI)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Alternative ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

### 3. Frontend Setup (React + Vite)

```bash
cd agriconnect_frontend

# Install node dependencies
npm install

# Start development server
npm run dev
```
- **Web Application URL**: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Test Suite Execution

### Frontend Unit & Component Tests (Vitest)
```bash
cd agriconnect_frontend
npm test
# Result: 18 Test Suites Passed | 269 Tests Passed (100%)
```

### Production Build Validation
```bash
cd agriconnect_frontend
npm run build
# Result: Vite production build completed with 0 errors
```

### Backend E2E Architecture Integration Tests
```bash
cd agriconnect_backend
python tests/test_e2e_architecture.py
# Result: 31 / 31 Scenarios Passed (100% DB & RBAC integrity)
```

---

## 📁 Repository Structure

```
final-year-project/
├── agriconnect_backend/          # FastAPI REST Backend
│   ├── app/
│   │   ├── admin/                # Platform Governance & Disputes
│   │   ├── api/                  # API Route Controllers
│   │   ├── bookings/             # Rental State Machine & Schedules
│   │   ├── chat/                 # WebSocket Real-Time Chat
│   │   ├── core/                 # Database engine & Configuration
│   │   ├── crop_calendar/        # Phenology Task Scheduler
│   │   ├── crop_doctor/          # AI Disease Diagnosis Engine
│   │   ├── mandi/                # APMC Live Commodity Rates
│   │   ├── models/               # SQLAlchemy ORM Data Models (52 tables)
│   │   ├── payments/             # Razorpay, Escrow, Invoices & Refunds
│   │   ├── reviews/              # Star Ratings & Notification Dispatch
│   │   ├── schemas/              # Pydantic Request/Response Models
│   │   ├── services/             # Core Business Logic Services
│   │   └── weather/              # Agro-Meteorology & OpenWeather
│   ├── main.py                   # App Initialization & CORS Routing
│   ├── requirements.txt          # Python Dependencies
│   └── tests/                    # Integration & E2E Test Suite
├── agriconnect_frontend/         # React + Vite Frontend
│   ├── src/
│   │   ├── api/                  # Axios HTTP API Clients
│   │   ├── components/           # Reusable Modular UI Components
│   │   ├── context/              # Zustand Auth & Cart Global Stores
│   │   ├── pages/                # 30+ Application Route Views
│   │   └── test/                 # 18 Vitest Component & Unit Suites
│   ├── package.json              # Node Dependencies & Scripts
│   └── vite.config.js            # Vite Bundler Configuration
├── agriconnect.sql               # Complete MySQL Database Schema
└── README.md                     # Project Master Documentation
```

---

## 📜 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
