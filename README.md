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
- PostgreSQL 12+ (local or Docker)
- Docker & Docker Compose (for containerized setup)

### Option 1: Local Python + Docker Postgres

```bash
# Clone the repo
git clone <repo-url>
cd aws-solution-architect-labs

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start PostgreSQL in Docker
docker run -d \
  --name postgres-local \
  -e POSTGRES_USER=devuser \
  -e POSTGRES_PASSWORD=devpass123 \
  -e POSTGRES_DB=taskdb \
  -p 5432:5432 \
  postgres:14

# Run migrations
alembic upgrade head

# Start FastAPI server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Option 2: Docker Compose (Everything Containerized)

```bash
# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f api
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
│   ├── main.py           # FastAPI app entry point
│   ├── models.py         # SQLAlchemy models (User, Task)
│   ├── schemas.py        # Pydantic schemas
│   ├── database.py       # Database connection
│   ├── auth.py           # JWT authentication
│   └── routes/
│       ├── users.py      # User endpoints
│       └── tasks.py      # Task endpoints
├── frontend/
│   ├── index.html        # Dashboard
│   ├── login.html        # Login page
│   └── js/
│       └── app.js        # Frontend logic
├── migrations/           # Alembic database migrations
├── docker-compose.yml    # Local development setup
├── Dockerfile            # Container image definition
├── requirements.txt      # Python dependencies
├── .env.example          # Environment variables template
└── README.md             # This file
```

---

## API Endpoints

### Authentication
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login, get JWT token

### Tasks
- `GET /api/tasks` — List user's tasks
- `POST /api/tasks` — Create new task
- `GET /api/tasks/{task_id}` — Get task details
- `PUT /api/tasks/{task_id}` — Update task
- `DELETE /api/tasks/{task_id}` — Delete task

### Health
- `GET /health` — Health check (for ALB)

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

See `TROUBLESHOOTING.md` for common issues:
- Database connection errors
- Docker build failures
- ALB health check failures
- Cost optimization tips

---

## References

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [SQLAlchemy ORM](https://www.sqlalchemy.org/)
- [AWS EC2 User Guide](https://docs.aws.amazon.com/ec2/)
- [AWS RDS User Guide](https://docs.aws.amazon.com/rds/)
- [AWS ALB Documentation](https://docs.aws.amazon.com/elasticloadbalancing/)

