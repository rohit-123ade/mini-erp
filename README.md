# Mini ERP + CRM Operations Portal

A full-stack case-study implementation for a wholesale/distribution company.

## Stack
- Backend: Node.js, TypeScript, Express, PostgreSQL, JWT
- Frontend: React + TypeScript + Vite
- Deployment: Vercel/Netlify + Render/Railway + Neon/Supabase

## Modules
1. JWT Authentication and roles
2. Customer CRM
3. Product and Inventory
4. Stock movement
5. Sales Challan
6. Responsive admin UI

## Roles
ADMIN, SALES, WAREHOUSE, ACCOUNTS

## Local Setup

### Backend
```bash
cd backend
npm install
copy .env.example .env
```
Set DATABASE_URL and JWT_SECRET in `.env`.

Create database `mini_erp_crm`, then run:
```bash
psql YOUR_DATABASE_URL -f database/schema.sql
psql YOUR_DATABASE_URL -f database/seed.sql
npm run dev
```

Backend runs on http://localhost:5000.

### Frontend
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend runs on http://localhost:5173.

## Demo credentials
- admin@gmail.com / Admin@123
- sales@gmail.com / Sales@123
- warehouse@gmail.com / Warehouse@123
- accounts@gmail.com / Accounts@123

If a seeded bcrypt hash is incompatible with your local bcrypt version, create users through a one-time script using bcrypt.hash() instead of storing plaintext passwords.

## Core business rule
Draft challans do not reduce stock. Confirmed challans reduce stock and create an OUT stock movement. Insufficient stock returns HTTP 400 and stock never goes below zero.

## API
POST /api/auth/login
GET/POST/PUT/DELETE /api/customers
GET/POST/PUT /api/products
GET /api/stock/movements
POST /api/stock/in
POST /api/stock/out
GET/POST /api/challans
GET /api/challans/:id
POST /api/challans/:id/confirm

## Deployment
Backend:
- Build: npm run build
- Start: npm start
- Set DATABASE_URL, JWT_SECRET, FRONTEND_URL

Frontend:
- Build: npm run build
- Set VITE_API_URL to the deployed backend `/api`.

## Security
Never commit `.env`. Replace demo credentials before any real deployment.

## Known limitations
- Basic dashboard and CRUD UI are intentionally lightweight.
- No PDF invoice export in this base implementation.
- No S3 image upload.
- No automated CI/CD.
