# 🌾 AgriConnect — Complete Frontend Development Roadmap & Architecture Guide

This document is a **comprehensive, step-by-step structural blueprint** designed to guide the Frontend Developer in building the web application for **AgriConnect** from scratch. 

It covers the recommended tech stack, standard folder architecture, API connection patterns, component responsibilities, and an exact execution roadmap aligning with the backend FastAPI services.

---

## 🛠️ 1. Recommended Tech Stack & Initial Setup

We recommend building the frontend as a **Single Page Application (SPA)** using fast, modern React tooling:

| Core Technology | Choice / Library | Purpose & Rationale |
| :--- | :--- | :--- |
| **Framework** | **React 18 + Vite** | Blazing fast build times, modern ES modules, hot module replacement. |
| **Styling** | **Tailwind CSS v3** | Utility-first CSS for rapid, responsive UI development without stylesheet clutter. |
| **Routing** | **React Router DOM v6** | Client-side routing, protected routes, role-based access control (RBAC). |
| **HTTP Client** | **Axios** | Interceptors for auto-attaching JWT tokens and handling 401 token refresh. |
| **State Management**| **Zustand** or **Redux Toolkit** | Lightweight global state management for User Auth, Roles, and Cart. |
| **Server State** | **TanStack Query (React Query)** | Auto-caching, loading states, background refetching for API calls. |
| **Icons & UI** | **Lucide React** + **Headless UI** | Clean, modern icons and accessible modals, dropdowns, and tabs. |
| **Notifications** | **React Hot Toast** | Beautiful toast notifications for success/error feedback. |

### 🚀 Initial Project Setup Commands
Run these terminal commands to initialize the project in a new `agriconnect_frontend` directory:
```bash
# 1. Create Vite project
npx create-vite@latest agriconnect_frontend --template react-js
cd agriconnect_frontend

# 2. Install core dependencies
npm install axios react-router-dom lucide-react react-hot-toast zustand @tanstack/react-query

# 3. Install and configure Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

---

## 📂 2. Recommended Folder Architecture

To keep the frontend scalable and clean as new backend modules are added, follow this strict feature-based directory layout inside `src/`:

```text
agriconnect_frontend/
├── public/                  # Static assets (logos, fallback images, icons)
├── src/
│   ├── api/                 # Axios clients & API request definitions
│   │   ├── axiosClient.js   # Base Axios instance with token interceptors
│   │   ├── authApi.js       # Register, login, OTP, profile endpoints
│   │   ├── equipmentApi.js  # Equipment CRUD, availability, bookings, status API
│   │   └── marketplaceApi.js# Future: Products, orders, cart API
│   │
│   ├── components/          # Reusable, stateless UI components
│   │   ├── common/          # Navbar, Footer, Sidebar, Loader, Modal, Button, Badge
│   │   ├── equipment/       # EquipmentCard, PricingTable, StatusHistoryTimeline
│   │   └── auth/            # OTPModal, ProtectedRoute, RoleGuard
│   │
│   ├── context/             # Global stores & Context providers
│   │   ├── useAuthStore.js  # Zustand store for user profile, JWT tokens, active roles
│   │   └── useCartStore.js  # Future: Shopping cart state
│   │
│   ├── hooks/               # Custom React hooks (e.g., useDebounce, useEquipment)
│   │
│   ├── pages/               # Page-level components corresponding to routes
│   │   ├── auth/            # LoginPage, RegisterPage, VerifyPhonePage
│   │   ├── dashboard/       # FarmerDashboard, OwnerDashboard, AdminDashboard
│   │   ├── equipment/       # EquipmentCatalogPage, EquipmentDetailPage, MyEquipmentPage
│   │   ├── bookings/        # MyBookingsPage (Renter), ReceivedBookingsPage (Owner)
│   │   └── NotFoundPage.jsx
│   │
│   ├── utils/               # Helper functions (date formatting, currency formatting, constants)
│   │   └── formatters.js    # e.g., formatCurrency(1200) -> "₹1,200"
│   │
│   ├── App.jsx              # Main routing tree and layout wrapper
│   ├── main.jsx             # React DOM root & query client provider
│   └── index.css            # Tailwind directives & custom global styles
├── .env                     # Environment variables (VITE_API_BASE_URL)
└── package.json
```

---

## 🔌 3. Core API Client Setup (`src/api/axiosClient.js`)

The FastAPI backend runs on `http://localhost:8000`. Create a `.env` file in the frontend root:
```env
VITE_API_BASE_URL=http://localhost:8000
```

### Writing the Interceptor (`src/api/axiosClient.js`)
All protected endpoints require an `Authorization: Bearer <access_token>` header. Set this up once using an Axios interceptor:

```javascript
import axios from 'react-auth-client/node_modules/axios';
import { toast } from 'react-hot-toast';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 1. Request Interceptor: Attach JWT Token from localStorage
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: Global Error & Token Expiration Handling
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.detail || 'Something went wrong';

    if (status === 401) {
      // Token expired or invalid — clear auth state and redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      toast.error('Session expired. Please log in again.');
    } else if (status === 403) {
      toast.error('You do not have permission to perform this action.');
    } else if (status === 429) {
      toast.error('Too many requests. Please slow down.');
    } else {
      toast.error(message);
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
```

---

## 🗺️ 4. Step-by-Step Implementation Roadmap

Follow this sequential build plan. Do not jump ahead until the previous phase is tested and stable.

---

### 🟢 Phase 1: Shell, Navigation & Role-Based Routing (Days 1–2)
**Goal:** Build the UI skeleton and ensure navigation adapts based on user role (`FARMER` vs. `EQUIPMENT_OWNER` vs. `SELLER`).

1. **Authentication Store (`useAuthStore.js`):**
   - Build a Zustand store to save `user` object, `access_token`, and active roles in `localStorage`.
   - Provide helper functions: `login(token, user)`, `logout()`, `hasRole(roleCode)`.
2. **Navigation Bar & Sidebar:**
   - **For Farmers:** Show links to *Marketplace*, *Rent Equipment*, *My Bookings*, *Weather*.
   - **For Equipment Owners:** Show links to *Owner Dashboard*, *My Equipment Listings*, *Received Bookings*, *Availability Calendar*.
3. **Protected Route Wrappers:**
   - `<ProtectedRoute>`: Redirects unauthenticated users to `/login`.
   - `<RoleGuard requiredRole="EQUIPMENT_OWNER">`: Restricts access to specific pages.

---

### 🟡 Phase 2: Authentication & Onboarding Module (Days 3–4)
**Goal:** Connect frontend forms to backend JWT & OTP authentication endpoints.

1. **Registration Page (`/register`):**
   - Form fields: First Name, Last Name, Phone (10 digits), Email, Password, Gender, Role Selection dropdown (`FARMER` / `EQUIPMENT_OWNER` / `SELLER`).
   - On submit ➔ `POST /api/v1/auth/register`.
   - On success (201 Created) ➔ Open **OTP Verification Modal**.
2. **OTP Verification Modal (`/verify-phone`):**
   - 6-digit number input box.
   - On submit ➔ `POST /api/v1/auth/verify-otp` with `{ phone, otp }`.
   - On success ➔ Mark verified, redirect to `/login`.
   - *Note on Dev Mode:* While backend has `DEBUG=True`, check the server console for the generated OTP (`[DEV] OTP for ...`).
3. **Login Page (`/login`):**
   - Provide toggle tabs: **"Login via Password"** vs **"Login via OTP"**.
   - Password form ➔ `POST /api/v1/auth/login/password` `{ phone, password }`.
   - OTP form ➔ step 1: `POST /api/v1/auth/send-otp`, step 2: `POST /api/v1/auth/login` `{ phone, otp }`.
   - Save returned `access_token` and user profile to store.

---

### 🔵 Phase 3: Equipment Rental Module (Core Feature!) (Days 5–9)
**Goal:** Build out the complete equipment rental marketplace and owner management dashboard (backend is 100% complete and tested).

#### Part A: Renter / Farmer View (Browsing & Booking)
1. **Equipment Catalog Page (`/equipment`):**
   - **Top Bar:** Search box, Category filter pills (`TRACTORS`, `HARVESTERS`, `IMPLEMENTS`), Status filter (`AVAILABLE`).
   - **Grid:** Render `<EquipmentCard>` showing thumbnail image, Equipment Name, Brand, Price per Unit (e.g., "₹1,200 / Acre"), and a "Book Now" button.
   - Connects to ➔ `GET /api/v1/equipment?category_id=...&status=AVAILABLE`.
2. **Equipment Detail Page (`/equipment/:id`):**
   - Left column: Image carousel (using display ordering from backend).
   - Right column: Equipment specifications, description, operator requirements badge (`WITH_OPERATOR_ONLY`, `BOTH`, etc.), operator charge rate.
   - Pricing Table showing available services (e.g., Plowing: ₹1200/Acre, Rotavator: ₹800/Hour).
   - Connects to ➔ `GET /api/v1/equipment/{id}`.
3. **Booking Wizard Modal:**
   - Date & Time picker for `booking_start` and `booking_end`.
   - Service selection radio buttons (choosing from equipment's pricing list).
   - Checkbox: *"Include Operator (+₹500/Day)"* (if equipment allows operator).
   - Text area for `booking_note` (field location, crop type).
   - Live Price Calculator displaying estimated total price.
   - Submit ➔ `POST /api/v1/equipment/{id}/book`.
4. **My Bookings Page (`/bookings/my`):**
   - List all rentals made by the logged-in farmer.
   - Show status badges: `PENDING` (yellow), `CONFIRMED` (blue), `IN_PROGRESS` (purple), `COMPLETED` (green), `CANCELLED` (red).
   - Action Button: **"Cancel Booking"** (only visible if status is `PENDING` or `CONFIRMED`) ➔ `PUT /api/v1/equipment/bookings/{id}/status` with `{ status: "CANCELLED" }`.

#### Part B: Equipment Owner View (Management & Fulfillment)
1. **Owner Dashboard (`/owner/dashboard`):**
   - Quick stats cards: Total Equipment Listings, Pending Bookings, Active Rentals, Total Earnings.
2. **My Equipment Management Page (`/owner/equipment`):**
   - Table/Grid of owned equipment with toggle switch to deactivate.
   - **"Add New Equipment" Wizard:**
     - Step 1: Select Category (`GET /api/v1/equipment/categories`), enter Name, Brand, Description, Operator Requirement rules.
     - Step 2: Configure Service Pricing (select services from `GET /api/v1/equipment/services` and assign prices).
     - Step 3: Submit creation ➔ `POST /api/v1/equipment`.
     - Step 4: Upload Images ➔ `POST /api/v1/equipment/{id}/image` using `FormData` (`multipart/form-data`).
3. **Availability Calendar Page (`/owner/equipment/:id/availability`):**
   - Calendar or date range picker to block out dates for maintenance or offline use.
   - Add slot ➔ `POST /api/v1/equipment/{id}/availability` with `{ available_from, available_to, status: "BLOCKED", reason }`.
4. **Received Bookings Management (`/owner/bookings/received`):**
   - Table of all rental requests submitted by farmers for the owner's equipment.
   - Connects to ➔ `GET /api/v1/equipment/bookings/received`.
   - **Status Action Control Panel:**
     - If `PENDING` ➔ Show **[Accept / Confirm]** button (`status: "CONFIRMED"`) & **[Reject]** button (`status: "REJECTED"`).
     - If `CONFIRMED` ➔ Show **[Start Work]** button (`status: "IN_PROGRESS"`).
     - If `IN_PROGRESS` ➔ Show **[Mark Completed]** button (`status: "COMPLETED"`).
   - **Status History Timeline Modal:**
     - Clicking "View Log" on any booking opens a modal fetching `GET /api/v1/equipment/bookings/{id}` and renders the `status_history` array as a vertical timeline showing who changed the status, when, and any remarks.

---

### 🟣 Phase 4: Future Modules Integration (As Backend Completes)
Once Phase 3 is delivered and tested, expand the UI for upcoming modules:
1. **Marketplace (Products & E-Commerce):**
   - Product catalog for seeds, fertilizers, and pesticides.
   - Shopping cart drawer and checkout flow.
   - Razorpay payment modal integration.
2. **Weather & Crop Advisory:**
   - Dashboard widget fetching live weather from `/api/v1/weather`.
   - Crop advisory / disease detection upload forms.
3. **Admin Verification Dashboard:**
   - For users with `ADMIN` role: KYC document review queue (`UserDocument` verification requests).

---

## 🔗 5. Complete Frontend ➔ Backend API Connection Matrix

Give this reference table to your frontend developer so they know exact endpoints, HTTP methods, and payload structures:

### Authentication & Setup
| Frontend Action / Page | HTTP Method | Backend Endpoint | Request Payload / Params |
| :--- | :---: | :--- | :--- |
| **Register User** | `POST` | `/api/v1/auth/register` | `{ first_name, last_name, phone, email, password, gender, role_code }` |
| **Verify OTP** | `POST` | `/api/v1/auth/verify-otp` | `{ phone, otp }` |
| **Send/Resend OTP** | `POST` | `/api/v1/auth/send-otp` | `{ phone }` |
| **Login via Password** | `POST` | `/api/v1/auth/login/password`| `{ phone, password }` |
| **Login via OTP** | `POST` | `/api/v1/auth/login` | `{ phone, otp }` |
| **Get User Profile** | `GET` | `/api/v1/auth/me` | *Headers:* `Authorization: Bearer <token>` |

### Equipment Rental (Categories & Services)
| Frontend Action / Page | HTTP Method | Backend Endpoint | Request Payload / Params |
| :--- | :---: | :--- | :--- |
| **Fetch Categories** | `GET` | `/api/v1/equipment/categories`| `?skip=0&limit=100` (e.g. Tractors, Harvesters) |
| **Fetch Services** | `GET` | `/api/v1/equipment/services` | `?skip=0&limit=100` (e.g. Plowing, Harvesting) |

### Equipment Listing & Owner Management
| Frontend Action / Page | HTTP Method | Backend Endpoint | Request Payload / Params |
| :--- | :---: | :--- | :--- |
| **Browse All Equipment**| `GET` | `/api/v1/equipment` | `?category_id=...&status=AVAILABLE` |
| **View Equipment Detail**| `GET` | `/api/v1/equipment/{id}` | N/A |
| **Owner: List My Equip.**| `GET` | `/api/v1/equipment/my` | *Headers:* `Authorization: Bearer <token>` |
| **Owner: Create Equip.** | `POST` | `/api/v1/equipment` | `{ category_id, equipment_name, brand_name, description, operator_requirement, operator_charge, pricing: [{service_id, price}] }` |
| **Owner: Update Equip.** | `PUT` | `/api/v1/equipment/{id}` | `{ equipment_name, description, status, ... }` |
| **Owner: Delete (Soft)** | `DELETE`| `/api/v1/equipment/{id}` | N/A (Marks equipment as `is_active=False`) |
| **Owner: Upload Image** | `POST` | `/api/v1/equipment/{id}/image`| `FormData`: `file=<file_blob>` (Multipart form) |

### Availability & Time Slots
| Frontend Action / Page | HTTP Method | Backend Endpoint | Request Payload / Params |
| :--- | :---: | :--- | :--- |
| **Fetch Equip. Slots** | `GET` | `/api/v1/equipment/{id}/availability` | N/A |
| **Owner: Add Time Slot** | `POST` | `/api/v1/equipment/{id}/availability` | `{ available_from, available_to, status: "BLOCKED"\|"AVAILABLE", reason }` |
| **Owner: Remove Slot** | `DELETE`| `/api/v1/equipment/availability/{slot_id}`| N/A |

### Bookings & Fulfillment Workflow
| Frontend Action / Page | HTTP Method | Backend Endpoint | Request Payload / Params |
| :--- | :---: | :--- | :--- |
| **Farmer: Book Equip.** | `POST` | `/api/v1/equipment/{id}/book`| `{ equipment_id, service_id, booking_start, booking_end, operator_selected: bool, booking_note }` |
| **Farmer: My Bookings** | `GET` | `/api/v1/equipment/bookings/my`| *Headers:* `Authorization: Bearer <token>` |
| **Owner: Received Book.**| `GET` | `/api/v1/equipment/bookings/received`| *Headers:* `Authorization: Bearer <token>` |
| **View Booking & Log** | `GET` | `/api/v1/equipment/bookings/{id}`| Returns details + `status_history` array |
| **Update Booking Status**| `PUT` | `/api/v1/equipment/bookings/{id}/status`| `{ status: "CONFIRMED"\|"IN_PROGRESS"\|"COMPLETED"\|"REJECTED"\|"CANCELLED", remarks: "..." }` |

---

## 🎯 6. Status State Machine Rules for UI Buttons

When building the **booking status action buttons**, follow these strict validation rules from the backend state machine so buttons are only shown when valid:

```mermaid
stateDiagram-v2
    [*] --> PENDING : Farmer Creates Booking
    
    PENDING --> CONFIRMED : Owner Accepts
    PENDING --> REJECTED : Owner Rejects
    PENDING --> CANCELLED : Farmer Cancels
    
    CONFIRMED --> IN_PROGRESS : Owner Starts Work
    CONFIRMED --> CANCELLED : Farmer/Owner Cancels
    
    IN_PROGRESS --> COMPLETED : Owner Finishes Work
    IN_PROGRESS --> CANCELLED : Emergency Cancel
    
    COMPLETED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

- **If you are the Renter (Farmer):** You can only trigger `CANCELLED` (if current status is not already completed/rejected).
- **If you are the Owner:**
  - On `PENDING`: Show **Confirm** and **Reject**.
  - On `CONFIRMED`: Show **Start Work** (`IN_PROGRESS`).
  - On `IN_PROGRESS`: Show **Mark Completed** (`COMPLETED`).
  - Once `COMPLETED`, `REJECTED`, or `CANCELLED`, hide all action buttons (terminal state).

---

## 💡 7. Pro-Tips for the Frontend Developer
1. **Start with API Testing:** Before writing complex React components, test the API endpoints using Postman or Thunder Client to familiarize yourself with the JSON responses.
2. **Handle Loading & Empty States:** Always show a spinner or skeleton loader while fetching data from Axios, and render friendly fallback illustrations when lists (like *My Bookings* or *My Equipment*) are empty.
3. **Use Toast Feedback:** Show a success toast whenever an equipment listing is created, a booking is confirmed, or an OTP is verified.
4. **JWT Expiry Handled Cleanly:** Our interceptor automatically redirects to `/login` if a token expires (401 status), ensuring the user never gets stuck in a broken state.
