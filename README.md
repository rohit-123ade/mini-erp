# Mini ERP + CRM Operations Portal

A full-stack **ERP + CRM** for a wholesale/distribution company: authentication with role-based access, customer relationship management (with follow-ups), product & inventory tracking (with an audit trail), and sales challans that move stock transactionally.

Built as a case-study assignment. Backend: **Node.js + Express + TypeScript + Prisma + PostgreSQL**. Frontend: **React + Vite + TypeScript** with a custom responsive CSS admin theme. Everything ships ready for local dev **and** one-command Docker deployment.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Database model](#database-model)
- [Role matrix](#role-matrix)
- [Quick start — Docker](#quick-start--docker)
- [Quick start — manual (local dev)](#quick-start--manual-local-dev)
- [Environment variables](#environment-variables)
- [API summary](#api-summary)
- [End-to-end flow to verify](#end-to-end-flow-to-verify)
- [Assumptions](#assumptions)
- [Deployment](#deployment)
- [Bonus features](#bonus-features)
- [Project structure](#project-structure)

---

## Features

### 🔐 Authentication & authorization
- JWT login → bearer token stored client-side, sent on every request.
- Four roles: **Admin, Sales, Warehouse, Accounts**.
- Route-level guards on the API (`authenticate` + `authorize(...roles)`) and on the UI (`RequireRole`).
- Bcrypt-hashed passwords; disabled users are rejected at login and on each request.

### 👥 Customer CRM
- Full customer record: name, mobile, email, business name, **GST number (validated)**, type (Retail / Wholesale / Distributor), address, status (Lead / Active / Inactive), follow-up date, notes.
- Search by name / business / mobile, filter by status and type, pagination.
- Detail view with a **follow-up timeline** and an add-follow-up form.

### 📦 Product & inventory
- Products: name, **SKU (unique, uppercase-normalised)**, category, unit price, **current stock**, low-stock alert threshold, location.
- Search, category filter, **low-stock filter**, pagination.
- Every stock change is a **StockMovement** row: product, quantity, type (IN / OUT), reason, who did it, timestamp — a full audit trail per product.

### 🧾 Sales challans
- Create a challan for a customer with multiple products + quantities (draft or confirmed).
- Auto-generated challan number `CHL-YYYY-NNNNNN`.
- **Draft** touches no stock. **Confirm** deducts stock in a single DB transaction and writes OUT movements.
- **No-negative-stock guard**: requesting more than available returns `400` naming the product and SKU.
- **Product snapshot** (name, SKU, price at time of sale) stored on each line item — edits to the product later don't rewrite history.
- Cancel a confirmed challan to **restore stock** (IN movement).
- Downloadable **PDF invoice** per challan (bonus).

### 📊 Dashboard
- Live counts (customers, products, open challans), low-stock alert list, and recent challans.

---

## Tech stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20+ |
| API | Express 4, TypeScript (ESM, `NodeNext`) |
| ORM | Prisma 6 (PostgreSQL) with interactive transactions (`Serializable`) |
| Validation | Zod schemas → structured 400s |
| Auth | `jsonwebtoken` + `bcryptjs` |
| PDF | `pdfkit` |
| Frontend | React 18, Vite 6, TypeScript, react-router-dom |
| HTTP client | Axios (token interceptor, auto-logout on 401) |
| Styling | Custom CSS admin theme (variables, sidebar, responsive) |
| Infra | Docker + docker-compose (nginx serves the SPA and proxies `/api`) |
| CI | GitHub Actions — typecheck + build on push/PR |

---

## Database model

```
User ─┬─< CustomerFollowUp >── Customer
      └─< StockMovement >───── Product
      └─< Challan >─────────── Customer
                             └─< ChallanItem >── Product (id link)
                                              + productSnapshot JSON (price frozen at sale)
      Counter  (challan-number sequence, bumped inside the confirm transaction)
```

Relationships cascade: deleting a customer removes its follow-ups; deleting a product removes its movements/items. Challan numbers come from a `Counter` row incremented in the same transaction as creation — no gaps/duplicates.

---

## Role matrix

| Action | Admin | Sales | Warehouse | Accounts |
|---|:---:|:---:|:---:|:---:|
| Manage users | ✅ | — | — | — |
| Customers: read / add / edit / follow-ups | ✅ | ✅ | ✅ read | ✅ read |
| Products: read / add / edit | ✅ | ✅ read | ✅ | ✅ read |
| Manual stock IN/OUT | ✅ | — | ✅ | — |
| Challans: create / confirm / cancel / PDF | ✅ | ✅ | ✅ read | ✅ read |
| Dashboard | ✅ | ✅ | ✅ | ✅ |

---

## Quick start — Docker

> Requires **Docker Desktop** (or Docker Engine) with Compose v2. No Node.js needed.

```bash
git clone <your-repo-url> full-stack
cd full-stack

# optional: set a real JWT secret
cp .env.example .env

docker compose up --build
```

- App → **http://localhost:3000**
- API → **http://localhost:8081/api/health**
- Migrations apply automatically on server boot (`prisma migrate deploy`), and the seed runs once.

| Login | Password | Role |
|---|---|---|
| `admin@erp.com` | `Admin@123` | Admin |
| `sales@erp.com` | `Sales@123` | Sales |
| `warehouse@erp.com` | `Warehouse@123` | Warehouse |
| `accounts@erp.com` | `Accounts@123` | Accounts |

---

## Quick start — manual (local dev)

Requires **Node 20+** and a **PostgreSQL** database (or use the compose file for the DB only).

### 1. Database
```bash
docker compose up db -d     # starts only postgres on localhost:5432
```

### 2. Backend
```bash
cd server
cp .env.example .env        # then edit values (JWT secret, etc.)
npm install
npx prisma migrate dev      # apply migrations
npm run db:seed             # create demo users/customers/products/challans
npm run dev                 # API on http://localhost:8081
```

### 3. Frontend
```bash
cd client
npm install
npm run dev                 # Vite dev server on http://localhost:5173
```

Vite proxies `/api/*` → `http://localhost:8081` (see `vite.config.ts`), so no CORS setup is needed in dev.

---

## Environment variables

### Server (`server/.env`)
| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | ✅ | — | `postgresql://erp:erp_password@localhost:5432/erp_crm?schema=public` |
| `JWT_SECRET` | ✅ | — | Long random string; `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | — | `8h` | `jsonwebtoken` expiresIn format |
| `PORT` | — | `8080` | **8081** in the shipped `.env.example` to avoid local clashes |
| `CLIENT_ORIGIN` | — | `http://localhost:5173` | Allowed CORS origin in production |
| `NODE_ENV` | — | `development` | `production` enables strict CORS |

### Client (`client/.env`)
| Variable | Required | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | only for deploys | Absolute API URL when the SPA is hosted separately. Omit locally — Vite/nginx proxy `/api`. |

### Compose (root `.env`)
| Variable | Required | Notes |
|---|---|---|
| `JWT_SECRET` | — | Overrides the in-file default for the `server` container |

---

## API summary

Base URL (dev): `http://localhost:8081/api` — all responses: `{ success, data | error, meta? }`.

| Method | Endpoint | Auth | Body / Query |
|---|---|---|---|
| POST | `/auth/login` | — | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | any | — |
| GET | `/users` | Admin | `page, limit` |
| POST | `/users` | Admin | `{ name, email, password, role, active? }` |
| PATCH | `/users/:id` | Admin | partial user fields |
| GET | `/customers` | any | `q, status, customerType, page, limit` |
| POST | `/customers` | Sales/Admin | full customer object (see schema) |
| GET | `/customers/:id` | any | — |
| PATCH | `/customers/:id` | Sales/Admin | partial customer fields |
| GET | `/customers/:id/follow-ups` | any | — |
| POST | `/customers/:id/follow-ups` | Sales/Admin | `{ note, followUpDate? }` |
| GET | `/products` | any | `q, category, lowStock, page, limit` |
| POST | `/products` | Warehouse/Admin | `{ name, sku, category, unitPrice, currentStock?, minStockAlertQty?, location? }` |
| GET | `/products/:id` | any | — |
| PATCH | `/products/:id` | Warehouse/Admin | partial product fields |
| GET | `/products/:id/movements` | any | `page, limit` |
| GET | `/stock-movements` | any | `type, page, limit` |
| POST | `/stock-movements` | Warehouse/Admin | `{ productId, quantityChanged, type: IN\|OUT, reason }` |
| GET | `/challans` | any | `status, q, page, limit` |
| POST | `/challans` | Sales/Admin | `{ customerId, status?, items: [{ productId, quantity }] }` |
| GET | `/challans/:id` | any | — |
| PATCH | `/challans/:id` | Sales/Admin | edit a **draft** only |
| POST | `/challans/:id/confirm` | Sales/Admin | — |
| POST | `/challans/:id/cancel` | Sales/Admin | — |
| GET | `/challans/:id/invoice.pdf` | any | PDF download |
| GET | `/dashboard/stats` | any | — |

**Error conventions** — `400` validation (field-level `errors` map), `401` missing/invalid token, `403` wrong role, `404` not found, `409` duplicate (SKU/email), `500` fallback.

A ready-made **Postman collection** (login → token chaining → all endpoints) is in [`postman/collection.json`](postman/collection.json).

---

## End-to-end flow to verify

1. Login as `sales@erp.com` → create a customer → add a follow-up.
2. Login as `warehouse@erp.com` → create a product (e.g. 100 units) → add a manual OUT movement (should log and reduce stock).
3. Login as `sales@erp.com` → create a **draft** challan → confirm stock is unchanged.
4. Confirm the challan → stock deducts, an OUT movement appears, status → Confirmed.
5. Create a second challan with quantity **greater than stock** → expect `400` naming the product/SKU.
6. Cancel the confirmed challan → stock is restored (IN movement).
7. Download the challan's **PDF invoice**.
8. As `accounts@erp.com` → everything above is read-only; writing returns `403`.

---

## Assumptions

1. Cancelling a **confirmed** challan restores stock (an IN movement) — the sensible ERP default.
2. **Draft** challans never touch stock; only confirm does.
3. A **product snapshot** (name/SKU/price) is frozen on every challan line at creation, so later product edits don't rewrite history.
4. Single-company, single currency (₹ / INR — GST implies India).
5. JWT bearer auth; no refresh tokens; passwords bcrypt-hashed.
6. Local dev uses Dockerized Postgres; deployed environments can point `DATABASE_URL` at a hosted Postgres (Neon/Supabase/Render).

---

## Deployment

Full step-by-step guide (Render + Neon for backend, Vercel/Netlify for frontend, plus AWS notes): **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

---

## Bonus features

- ✅ Dockerized dev **and** prod (`docker compose up --build`).
- ✅ GitHub Actions CI — `typecheck` + `build` on push/PR.
- ✅ **PDF invoice** download per challan.
- ✅ S3 image upload noted in deployment docs (additive; images weren't part of the spec).

---

## Project structure

```
full-stack/
├── server/                 # Express + TS + Prisma
│   ├── prisma/             # schema, migrations, seed
│   ├── src/
│   │   ├── config/         # env loading
│   │   ├── controllers/    # request handlers
│   │   ├── middleware/     # auth, validation, error handling
│   │   ├── routes/         # REST routes + role guards
│   │   ├── services/       # business logic (challans, stats, invoices)
│   │   ├── utils/          # AppError, jwt, pagination, logger
│   │   └── validators/     # Zod schemas
│   └── Dockerfile
├── client/                 # React + Vite + TS
│   ├── src/
│   │   ├── api/            # axios client + typed endpoint helpers
│   │   ├── components/     # layout, guards, UI atoms
│   │   ├── context/        # auth
│   │   ├── pages/          # all screens
│   │   ├── styles/         # custom admin theme
│   │   └── types/
│   ├── Dockerfile          # multi-stage build → nginx
│   └── nginx.conf          # SPA fallback + /api proxy
├── docker-compose.yml      # db + server + client
├── docs/DEPLOYMENT.md
├── postman/collection.json
└── .github/workflows/ci.yml
```
