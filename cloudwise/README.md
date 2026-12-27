# CloudWise

## 1. Project Overview
- **Project name:** CloudWise
- **Student name:** Akshat Gupta
- **University roll number:** 2500320100138
- **Section:** CSE 1
- **Problem chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary:** Cloud cost advisor recommending service/deployment models with 24-hour elasticity and break-even simulation.

---

## 2. System Parameters

All system parameters and ABES Cloud rate card values live in a single file: **`src/lib/config.ts`**.

| Parameter | Value | Config Key |
|---|---|---|
| Target utilisation | `70%` per instance (`0.7`) | `SYSTEM_PARAMS.targetUtilisation` |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMS.minInstances` |
| Scale-up delay | `1 hour` | `SYSTEM_PARAMS.scaleUpDelayHours` |
| Billing month | `30 days` (`720 hours`) | `SYSTEM_PARAMS.hoursPerMonth` |

Formula used in `src/lib/engine.ts`:

```text
instances_needed(h) = max(1, ceil(req_per_sec(h) / (instance_capacity * 0.70)))
```

ABES Cloud rate card (`RATE_CARD` in `src/lib/config.ts`):
- IaaS VM Small (2 vCPU, 4 GB RAM): ₹4/hr, 100 req/s
- IaaS VM Medium (4 vCPU, 8 GB RAM): ₹8/hr, 200 req/s
- IaaS VM Large (8 vCPU, 16 GB RAM): ₹16/hr, 400 req/s
- Reserved IaaS (any size): 40% off, billed all 720 hours/month
- PaaS app instance: ₹6/hr, 150 req/s
- SaaS subscription: ₹150/user/month, unlimited
- On-premise server (= VM Large): ₹2,40,000 one-time over 36 months + ₹3,000/month upkeep, 400 req/s
- Storage: ₹2/GB-month
- Data transfer out: ₹5/GB

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](./architecture.png)

| Layer | Technology / Service | Service Model | Why this layer fits |
|---|---|---|---|
| Frontend (UI) | Next.js (App Router, React, Recharts) on **Vercel Hobby** | PaaS / Serverless Hosting | Zero server maintenance, automatic HTTPS, global CDN caching for static pages and assets. |
| Backend (API) | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`) on **Vercel Serverless Functions** | PaaS (Serverless / FaaS) | Stateless execution that scales to zero when idle and scales horizontally during bursts. |
| Database | **PostgreSQL** on **Neon Free** (or Supabase Free) | PaaS (Managed Database) | Persistent cloud storage for saved scenarios so restarts or redeploys never lose data. |
| Object Storage | Not needed | — | This problem stores structured JSON scenarios only, no binary file uploads. |
| Source Code | **GitHub** (public repository) | SaaS | Version control, commit history, and automatic CI/CD deploys to Vercel on push. |

**Stateless design:** Nothing is stored in server memory or local disk. All saved scenarios persist in PostgreSQL using `DATABASE_URL` from environment variables.

---

## 4. Proof of Zero Cost

Free-tier services used:
- **Vercel Hobby (Free):** Personal non-commercial hosting for frontend pages and serverless API routes.
- **Neon Free (or Supabase Free):** Managed PostgreSQL database for saved scenarios (free tier, scale-to-zero).
- **GitHub Free:** Public repository hosting.

**Zero-cost confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users

If all 800 students open CloudWise at the same time:
- **What stays fast:** Static UI assets and pre-rendered pages are served from Vercel's edge CDN, and `POST /api/estimate` is pure CPU math with no database calls.
- **What fails first:** **Database connections** on the free PostgreSQL tier if hundreds of students save or load `/scenario/{id}` simultaneously. Cold starts on Neon (scale-to-zero after 5 minutes idle) also make the very first query slower.
- **How elasticity handles it:**
  - Serverless API functions automatically spin up concurrent instances to absorb request spikes.
  - Using a connection pooler (Neon's `-pooler` URL or Supabase transaction pooler) prevents hitting `max_connections`.
  - Adding HTTP caching (`Cache-Control`) on read-only scenario pages reduces repeat DB reads.

---

## 6. Setup and API

### Run locally

```bash
npm install
cp .env.example .env.local
# Add your free Neon/Supabase DATABASE_URL in .env.local
npm run dev
```

Open `http://localhost:3000`.

### Environment variables (from `.env.example`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string for saved scenarios (Neon or Supabase). |
| `APP_COMMIT_SHA` | Optional override for `/health` commit SHA. Vercel injects `VERCEL_GIT_COMMIT_SHA` automatically. |

### REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Returns `{ "roll_no": "2500320100138", "problem": 2, "commit": "<sha>" }`. |
| `POST` | `/api/estimate` | Accepts a workload JSON body and returns recommendation, monthly cost breakdown, elasticity simulation, mixed plan, and break-even data. |
| `GET` | `/api/scenarios` | Lists saved scenarios from PostgreSQL. |
| `POST` | `/api/scenarios` | Calculates and saves a scenario to PostgreSQL, returning its shareable `id`. |
| `GET` | `/api/scenarios/{id}` | Fetches a single saved scenario by ID. |
| `DELETE` | `/api/scenarios/{id}` | Deletes a saved scenario by ID. |

#### Example `POST /api/estimate` request

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "College ERP",
    "users": 1200,
    "storageGb": 350,
    "dataOutGb": 220,
    "needsOsControl": false,
    "dataOnCampus": true,
    "trafficCurve": [12,8,6,5,8,18,45,95,210,260,240,225,190,230,255,245,195,120,80,55,42,32,22,15]
  }'
```

---

## 7. Important Links

- **Live Demo:** `https://<your-vercel-domain>.vercel.app`
- **Health Endpoint:** `https://<your-vercel-domain>.vercel.app/health`
- **GitHub Repository:** `https://github.com/<your-username>/cloudwise`
- **Demo Video (2–3 min):** `https://<your-unlisted-youtube-or-drive-link>`

*(Update these placeholders right after deploying to Vercel and uploading your demo video.)*

---

## 8. Declaration

I confirm this project was built for the Fundamental Cloud Computing (25VA302) Cloud Hackathon 2026 by **Akshat Gupta (2500320100138), CSE 1**. I have reviewed, understood, and tested the implementation and can explain every file and calculation.

**AI tools declaration:** AI coding assistance was used to help scaffold boilerplate files, structure TypeScript calculations, and review UI styling. All parameters, architecture decisions, deployment setup, and final verification were checked and submitted by me.
