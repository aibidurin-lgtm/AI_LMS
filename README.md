# AI-LMS Assessment System

AI-powered Learning Management System for generating and evaluating assessments.

## Features

- **JWT Authentication** — Signup/Login with Student and Admin roles
- **Topic Management** — Domain → Module → Topic hierarchy with difficulty levels
- **AI Question Generation** — MCQ, True/False, Fill in Blanks, Code Output, Coding
- **Question Cache** — DB + Redis caching to reduce AI costs
- **Assessment Engine** — Timed tests with auto-save and question navigation
- **Evaluation Engine** — Local grading for MCQ/objective, AI evaluation for coding/descriptive
- **Results & Analytics** — Student dashboard with topic-wise performance; Admin overview

## Tech Stack

| Layer    | Technology                  |
| -------- | --------------------------- |
| Backend  | Python, FastAPI (async)     |
| Frontend | Next.js, React, Tailwind CSS|
| Database | PostgreSQL                  |
| Cache    | Redis                       |
| AI       | OpenAI API (gpt-4o-mini)    |

## Project Structure

```
ai-lms/
├── backend/
│   ├── app/
│   │   ├── api/          # Route handlers
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   ├── prompts/      # AI prompt templates
│   │   ├── middleware/    # Auth & rate limiting
│   │   ├── main.py       # FastAPI app
│   │   ├── config.py     # Settings
│   │   ├── database.py   # DB connection
│   │   └── seed.py       # Seed data
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/          # Next.js pages
│   │   ├── components/   # Shared components
│   │   └── lib/          # API client & auth utils
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- Redis (optional, gracefully degrades)
- OpenAI API key

### Backend Setup

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e .

# Create .env from example
cp .env.example .env
# Edit .env with your database URL and OpenAI key

# Start the server (creates tables on startup)
uvicorn app.main:app --reload

# Seed initial topics and admin user
python -m app.seed
```

Admin credentials after seeding: `admin@ailms.com` / `admin123`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:3000`

### Docker Compose

```bash
# Set your OpenAI key
export OPENAI_API_KEY=sk-...

docker compose up --build
```

## API Endpoints

| Method | Path                        | Description           | Auth     |
| ------ | --------------------------- | --------------------- | -------- |
| POST   | `/api/auth/signup`          | Register              | —        |
| POST   | `/api/auth/login`           | Login                 | —        |
| GET    | `/api/auth/me`              | Current user          | Required |
| GET    | `/api/topics/domains`       | List domains/modules  | Required |
| GET    | `/api/topics`               | List topics           | Required |
| POST   | `/api/topics`               | Create topic          | Admin    |
| POST   | `/api/assessments/generate-test` | Generate test    | Required |
| GET    | `/api/assessments/test/{id}`| Get test questions    | Required |
| POST   | `/api/assessments/save-answer` | Auto-save answer   | Required |
| POST   | `/api/assessments/submit-test` | Submit & evaluate  | Required |
| GET    | `/api/results/{user_id}`    | User results          | Required |
| GET    | `/api/results/analytics/me` | Student analytics     | Required |
| GET    | `/api/results/analytics/admin` | Admin analytics    | Admin    |
| GET    | `/api/health`               | Health check          | —        |

## Environment Variables

| Variable                  | Description                    | Default                          |
| ------------------------- | ------------------------------ | -------------------------------- |
| `DATABASE_URL`            | PostgreSQL connection string   | `postgresql+asyncpg://...`       |
| `REDIS_URL`               | Redis connection string        | `redis://localhost:6379/0`       |
| `JWT_SECRET_KEY`          | Secret for JWT tokens          | `change-me-in-production`        |
| `OPENAI_API_KEY`          | OpenAI API key                 | —                                |
| `OPENAI_MODEL`            | OpenAI model name              | `gpt-4o-mini`                    |
| `NEXT_PUBLIC_API_URL`     | Backend API URL for frontend   | `http://localhost:8000/api`      |
