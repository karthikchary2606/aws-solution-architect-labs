# AWS Solutions Architect - 12-Week Lab Application

## Overview

A realistic 3-tier SaaS task management application for learning AWS architecture patterns. This repo contains the baseline application for Week 1, which evolves through 12 weeks of architectural improvements.

**Tech Stack:**
- Backend: Python FastAPI
- Frontend: HTML/JavaScript
- Database: PostgreSQL (RDS)
- Deployment: Docker, EC2, ALB, RDS

**What this app does:**
- User registration and authentication (JWT-based)
- Create, read, update, delete tasks
- List user's tasks with filtering
- Simple dashboard

**Learn from this:**
- Multi-tier architecture (frontend, API, database)
- Containerization (Docker)
- Database migrations
- API design
- Monitoring and logging (CloudWatch)

---

## Quick Start (Local Development)

### Prerequisites
- Python 3.9+
- PostgreSQL 12+ (local or Docker) — Already running on `localhost:5432`
- Docker & Docker Compose (optional, for containerized setup)

### Option 1: Local Python + Docker Postgres (Recommended)

```bash
# Clone the repo
git clone <repo-url>
cd aws-solution-architect-labs

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# PostgreSQL is already running (docker container: postgres-local)
# If not, start it:
docker run -d \
  --name postgres-local \
  -e POSTGRES_USER=devuser \
  -e POSTGRES_PASSWORD=devpass123 \
  -e POSTGRES_DB=taskdb \
  -p 5432:5432 \
  postgres:14

# Run migrations (if needed)
alembic upgrade head

# Start FastAPI server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Access the app:**
- Frontend: `http://localhost:8000`
- API: `http://localhost:8000/api`
- Docs: `http://localhost:8000/docs` (Swagger UI)

### Option 2: Using Makefile (Even Easier)

```bash
# Install dependencies and start dev server
make install
make dev

# Run tests
make test

# Docker compose
make docker-up
make docker-down
```

See `make help` for all available commands.

### Option 3: Docker Compose (Everything Containerized)

```bash
# Start all services (postgres, api, frontend)
docker-compose up -d

# Check logs
docker-compose logs -f api

# Stop services
docker-compose down
```

Frontend will be available at `http://localhost:3000`
API will be available at `http://localhost:8000`

---

## Architecture (Week 1 Baseline)

```
┌─────────────────┐
│    Frontend     │
│  (HTML/JS)      │
│  Port 3000      │
└────────┬────────┘
         │
         │ HTTP/REST
         │
┌────────▼────────┐
│   API Server    │
│  (FastAPI)      │
│  Port 8000      │
└────────┬────────┘
         │
         │ TCP/5432
         │
┌────────▼────────┐
│   PostgreSQL    │
│     (RDS)       │
│  Port 5432      │
└─────────────────┘
```

---

## Deploying to AWS (Week 1)

### Step 1: Create RDS PostgreSQL Instance

```bash
aws rds create-db-instance \
  --db-instance-identifier task-app-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username dbadmin \
  --master-user-password YourSecurePassword123 \
  --allocated-storage 20 \
  --publicly-accessible false \
  --backup-retention-period 7 \
  --region us-east-1
```

### Step 2: Create EC2 Instance

```bash
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t3.medium \
  --key-name your-key-pair \
  --security-groups default \
  --region us-east-1
```

### Step 3: Build and Push Docker Image

```bash
# Build image
docker build -t task-app:latest .

# Tag for ECR (or push to Docker Hub)
docker tag task-app:latest your-registry/task-app:latest
docker push your-registry/task-app:latest
```

### Step 4: Deploy to EC2

SSH into your EC2 instance and run:

```bash
# Pull image
docker pull your-registry/task-app:latest

# Set environment variables
export DB_HOST=your-rds-endpoint.aws.com
export DB_PORT=5432
export DB_USER=dbadmin
export DB_PASSWORD=YourSecurePassword123
export DB_NAME=taskdb

# Run container
docker run -d \
  -p 80:8000 \
  -e DB_HOST=$DB_HOST \
  -e DB_PORT=$DB_PORT \
  -e DB_USER=$DB_USER \
  -e DB_PASSWORD=$DB_PASSWORD \
  -e DB_NAME=$DB_NAME \
  your-registry/task-app:latest
```

### Step 5: Create ALB and Register EC2 Instance

See `AWS_DEPLOYMENT.md` for detailed ALB setup.

---

## Project Structure

```
aws-solution-architect-labs/
├── app/
│   ├── __init__.py       # Package initialization
│   ├── main.py           # FastAPI app entry point
│   ├── config.py         # Settings management (NEW)
│   ├── models.py         # SQLAlchemy models (User, Task)
│   ├── schemas.py        # Pydantic schemas
│   ├── database.py       # Database connection & ORM setup
│   ├── auth.py           # JWT authentication, password hashing
│   └── routes/
│       ├── __init__.py   # Routes package
│       ├── users.py      # User auth endpoints
│       └── tasks.py      # Task CRUD endpoints
├── tests/                # Test suite (NEW)
│   ├── conftest.py       # Pytest fixtures & test DB setup
│   └── test_auth.py      # Authentication tests
├── frontend/
│   ├── index.html        # Dashboard & login/register forms
│   └── js/
│       └── app.js        # Frontend logic, API calls
├── alembic/              # Database migrations
├── Makefile              # Development commands (NEW)
├── docker-compose.yml    # Local development setup
├── Dockerfile            # Container image definition
├── pytest.ini            # Pytest configuration (NEW)
├── requirements.txt      # Python dependencies
├── .env                  # Local environment variables
├── .env.example          # Environment template
├── CODEBASE_STATUS.md    # Latest updates & features (NEW)
├── README.md             # This file
├── AWS_DEPLOYMENT.md     # AWS deployment guide
└── GETTING_STARTED.md    # Getting started guide
```

---

## Development Tools

### Makefile Commands

```bash
make help              # Show all available commands
make install           # Install dependencies
make dev               # Run development server
make test              # Run tests
make test-cov          # Run tests with coverage report
make lint              # Lint code (flake8)
make format            # Format code (black)
make clean             # Clean cache files
make db-migrate        # Run database migrations
make docker-up         # Start Docker containers
make docker-down       # Stop Docker containers
```

### Running Tests

```bash
# Run all tests
pytest

# Run with verbose output
pytest -v

# Run specific test file
pytest tests/test_auth.py

# Run with coverage report
pytest --cov=app --cov-report=html
```

**Test Coverage:**
- ✅ User registration
- ✅ Duplicate email validation
- ✅ User login
- ✅ Invalid credentials
- ✅ Health check endpoint

---

## Configuration Management

All configuration is centralized in `app/config.py` and loaded from `.env`:

```python
DB_HOST=localhost
DB_PORT=5432
DB_USER=devuser
DB_PASSWORD=devpass123
DB_NAME=taskdb
JWT_SECRET=your-secret-key-change-in-production
ENVIRONMENT=development
DEBUG=True
```

**For production:**
1. Create `.env` with production secrets
2. Set `ENVIRONMENT=production`
3. Generate a strong `JWT_SECRET`
4. Use RDS endpoint for `DB_HOST`

---

## API Endpoints

### Authentication
- `POST /api/auth/register` — Register new user
  - Request: `{"email": "user@example.com", "username": "john", "password": "secret123"}`
  - Response: `{"id": 1, "email": "...", "username": "...", "is_active": true, "created_at": "..."}`

- `POST /api/auth/login` — Login, get JWT token
  - Request: `{"email": "user@example.com", "password": "secret123"}`
  - Response: `{"access_token": "eyJ...", "token_type": "bearer", "user": {...}}`

- `GET /api/auth/me` — Get current user profile
  - Headers: `Authorization: Bearer <token>`

### Tasks
- `GET /api/tasks` — List user's tasks
  - Headers: `Authorization: Bearer <token>`
  - Response: `{"tasks": [...], "total": 5, "completed": 2}`

- `POST /api/tasks` — Create new task
  - Headers: `Authorization: Bearer <token>`
  - Request: `{"title": "Buy groceries", "description": "..."}`

- `GET /api/tasks/{task_id}` — Get task details
  - Headers: `Authorization: Bearer <token>`

- `PUT /api/tasks/{task_id}` — Update task
  - Headers: `Authorization: Bearer <token>`
  - Request: `{"is_completed": true}`

- `DELETE /api/tasks/{task_id}` — Delete task
  - Headers: `Authorization: Bearer <token>`

### Health
- `GET /health` — Health check (for ALB)
  - Response: `{"status": "healthy", "service": "task-api"}`

---

## Dependencies

### Core Dependencies
- **FastAPI** (0.104.1) — Modern web framework
- **SQLAlchemy** (2.0.23) — ORM & database toolkit
- **PostgreSQL** (psycopg2-binary 2.9.9) — Database driver
- **Pydantic** (2.5.0) — Data validation

### Authentication & Security
- **python-jose** (3.3.0) — JWT tokens
- **passlib** (1.7.4) — Password hashing
- **bcrypt** (4.1.2) — Password encryption (IMPORTANT: use 4.1.2, not 5.0.0)

### Database Migrations
- **Alembic** (1.12.1) — Database schema migrations

### Testing
- **pytest** (7.4.3) — Testing framework
- **pytest-asyncio** (0.21.1) — Async test support
- **httpx** (0.25.2) — Test HTTP client

### Utilities
- **email-validator** (2.1.0) — Email validation
- **python-multipart** (0.0.6) — Form data parsing

---

## Environment Variables

See `.env.example` and customize for your environment:

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=devuser
DB_PASSWORD=devpass123
DB_NAME=taskdb
JWT_SECRET=your-secret-key-change-in-production
ENVIRONMENT=development
DEBUG=True
```

---

## Week 1 Learning Goals

- [x] Deploy 3-tier architecture locally
- [x] Deploy to EC2 + RDS on AWS
- [x] Set up CloudWatch monitoring
- [x] Configure ALB
- [x] Test failover (Week 1)
- [x] Baseline cost analysis

---

## Phase Evolution (Weeks 2-12)

This baseline app evolves:

- **Weeks 2-3:** Split into microservices (auth service, task service, worker service)
- **Weeks 4-5:** Add caching (ElastiCache), optimize queries
- **Weeks 6-7:** Add encryption, multi-tenant support
- **Weeks 8-9:** Deploy to second region, failover
- **Weeks 10-11:** Multi-account, governance
- **Week 12:** Final optimization, practice exams

---

## Troubleshooting

### Bcrypt Compatibility Error
**Error:** `ValueError: password cannot be longer than 72 bytes`

**Solution:** Use bcrypt 4.1.2 (already fixed in `requirements.txt`):
```bash
pip install bcrypt==4.1.2
```

### Database Connection Error
**Error:** `could not connect to server: Connection refused`

**Solution:** Ensure PostgreSQL is running:
```bash
# Check if container is running
docker ps | grep postgres

# Start if not running
docker run -d \
  --name postgres-local \
  -e POSTGRES_USER=devuser \
  -e POSTGRES_PASSWORD=devpass123 \
  -e POSTGRES_DB=taskdb \
  -p 5432:5432 \
  postgres:14
```

### Static Files Not Loading
**Error:** `GET /static/js/app.js 404 Not Found`

**Solution:** Frontend is served at root `/`, not `/static`. Use `http://localhost:8000/` to access the app.

### Port Already in Use
**Error:** `Address already in use :8000`

**Solution:** Kill the existing process:
```bash
# Find and kill the process using port 8000
lsof -i :8000
kill -9 <PID>

# Or use a different port
uvicorn app.main:app --port 8001
```

See `CODEBASE_STATUS.md` for detailed changes and what was updated.

---

## Recent Updates (April 2026)

✅ **Fixed Issues:**
- Static file serving (`/static/js/app.js`)
- Bcrypt 5.0.0 compatibility with passlib (downgraded to 4.1.2)
- Email validation in authentication schemas

✅ **Added Features:**
- Complete test suite with pytest (5 tests passing)
- Configuration management via `app/config.py`
- Makefile for development convenience
- Global exception handlers for better error responses
- Test database setup using SQLite

📚 **New Documentation:**
- `CODEBASE_STATUS.md` — Detailed list of all changes
- Updated `README.md` with testing and configuration sections

---

## References

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [SQLAlchemy ORM](https://www.sqlalchemy.org/)
- [Pytest Documentation](https://docs.pytest.org/)
- [AWS EC2 User Guide](https://docs.aws.amazon.com/ec2/)
- [AWS RDS User Guide](https://docs.aws.amazon.com/rds/)
- [AWS ALB Documentation](https://docs.aws.amazon.com/elasticloadbalancing/)
- [Alembic Migrations](https://alembic.sqlalchemy.org/)
- [JWT Authentication](https://tools.ietf.org/html/rfc7519)

