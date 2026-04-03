# Getting Started - Your AWS Learning Lab

Welcome! You now have a complete 3-tier SaaS application to learn AWS architecture patterns.

---

## What You Have

**Complete Task Management Application:**
- ✅ Python FastAPI backend (REST API with JWT auth)
- ✅ HTML/JavaScript frontend (task dashboard)
- ✅ PostgreSQL database (user & task models)
- ✅ Docker containerization (ready for deployment)
- ✅ Production-ready code (logging, error handling, security)

**Everything is ready to:**
1. Run locally in 1 minute (Docker Compose)
2. Deploy to AWS in 20 minutes
3. Evolve through 12 weeks of architectural improvements

---

## Week 1: Your First Steps

### Start Here (Choose One)

#### Option A: Run Locally (Recommended First)
Perfect for learning the app without AWS costs.

```bash
cd aws-solution-architect-labs
docker-compose up -d
# Open http://localhost:3000
```

See `QUICKSTART.md` for full instructions.

---

#### Option B: Deploy to AWS Immediately
Skip local testing, go straight to EC2 + RDS.

Prerequisites:
- AWS account
- AWS CLI configured
- Key pair created in us-east-1

Follow `AWS_DEPLOYMENT.md` step-by-step.

---

### Week 1 Learning Goals

By end of Week 1, you should understand:

**Architecture:**
- [ ] 3-tier application structure (frontend, API, database)
- [ ] How components communicate (HTTP, TCP)
- [ ] What single-region, single-AZ means

**AWS Services:**
- [ ] EC2 basics (instance types, security groups)
- [ ] RDS PostgreSQL (managed database)
- [ ] Application Load Balancer (traffic routing)
- [ ] CloudWatch (monitoring and logs)

**Application:**
- [ ] User registration and authentication (JWT)
- [ ] REST API design
- [ ] Database schema (users, tasks)
- [ ] Frontend-backend communication

---

## File Guide

### Core Application
- `app/main.py` — FastAPI entry point
- `app/models.py` — Database models (User, Task)
- `app/schemas.py` — API request/response schemas
- `app/auth.py` — JWT authentication logic
- `app/routes/` — API endpoints (users, tasks)

### Frontend
- `frontend/index.html` — Dashboard UI
- `frontend/js/app.js` — Frontend logic

### Configuration
- `Dockerfile` — Container image definition
- `docker-compose.yml` — Local dev environment
- `requirements.txt` — Python dependencies
- `.env.example` — Environment variables template

### Documentation
- `README.md` — Complete project overview
- `QUICKSTART.md` — 5-minute local setup
- `AWS_DEPLOYMENT.md` — Step-by-step AWS deployment
- `GETTING_STARTED.md` — This file

---

## API Endpoints

All endpoints require JWT authentication (except registration and login).

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Login, get token
- `GET /api/auth/me` — Get current user

### Tasks
- `GET /api/tasks` — List user's tasks
- `POST /api/tasks` — Create task
- `GET /api/tasks/{id}` — Get specific task
- `PUT /api/tasks/{id}` — Update task
- `DELETE /api/tasks/{id}` — Delete task

### Health
- `GET /health` — Health check (for ALB)

See `README.md` API section for curl examples.

---

## Tech Stack Explained

### Backend: Python + FastAPI
- **Why:** Modern, fast, great for learning
- **What:** RESTful API with async support
- **Running:** Uvicorn (ASGI server)

### Frontend: HTML + JavaScript (Vanilla)
- **Why:** No build step, easy to understand
- **What:** Single-page app with local state management
- **Storage:** LocalStorage for JWT token

### Database: PostgreSQL
- **Why:** Standard SaaS choice, mature, powerful
- **Running:** Docker locally, RDS on AWS
- **Schema:** Users and Tasks with relationships

### Deployment: Docker
- **Why:** Consistent dev/prod, easy to AWS
- **What:** Container images for API and frontend
- **Orchestration:** Docker Compose (local), EC2 (AWS)

---

## Environment Setup

### Local Development
```bash
# Copy environment template
cp .env.example .env

# Start everything
docker-compose up -d

# View logs
docker-compose logs -f api
```

### AWS Deployment
```bash
# Create RDS
aws rds create-db-instance --db-instance-identifier task-app-db ...

# Create EC2
aws ec2 run-instances --image-id ami-xxx ...

# Deploy container
# (See AWS_DEPLOYMENT.md for full flow)
```

---

## Common Tasks

### Test Locally
```bash
# Open browser
http://localhost:3000

# Create account → login → create tasks
```

### Connect to Database
```bash
# From host
docker exec -it task-app-postgres psql -U devuser -d taskdb

# Query users
SELECT id, email, username FROM users;
```

### View API Logs
```bash
# All logs
docker-compose logs -f api

# Just errors
docker-compose logs api | grep -i error
```

### Rebuild After Code Changes
```bash
# Stop services
docker-compose down

# Rebuild
docker-compose up -d --build

# Check API
curl http://localhost:8000/health
```

---

## Week 1 Checklist

By end of this week, complete these:

**Setup:**
- [ ] Clone/download the repo
- [ ] Install Docker & Docker Compose
- [ ] Run locally successfully
- [ ] Create account and add tasks

**Testing:**
- [ ] Use API endpoints (curl or Postman)
- [ ] Check database contents
- [ ] View application logs
- [ ] Test error handling (try invalid credentials)

**AWS Deployment (if doing locally first):**
- [ ] Create RDS instance
- [ ] Create EC2 instance
- [ ] Push image to ECR
- [ ] Deploy container
- [ ] Create ALB and test

**Monitoring:**
- [ ] Enable CloudWatch logs
- [ ] View metrics (CPU, network)
- [ ] Set up cost alerts
- [ ] Record baseline cost

**Documentation:**
- [ ] Document architecture diagram
- [ ] Record RDS endpoint
- [ ] Record EC2 public IP
- [ ] Document baseline cost estimate

---

## Troubleshooting

### Port Already in Use?
```bash
# Find and kill process
lsof -i :3000
kill -9 <PID>
```

### Docker Connection Error?
```bash
# Ensure postgres is healthy
docker-compose ps

# Check logs
docker-compose logs postgres
```

### API Not Responding?
```bash
# Rebuild and restart
docker-compose down
docker-compose up -d --build

# Check API directly
curl http://localhost:8000/health
```

### Can't Login?
- Verify email/password match registration
- Check database has user: `SELECT * FROM users;`
- View API logs: `docker-compose logs api | grep -i error`

---

## Next: Phase 1 (Weeks 2-3)

Once Week 1 is complete, you'll evolve this app to:
- **Split into microservices** (auth, API, worker services)
- **Add message queue** (SQS for async tasks)
- **Multi-AZ setup** (failover testing)
- **Auto Scaling** (handle growing load)

Each phase builds on the baseline you're establishing now.

---

## Questions or Issues?

- **Local setup:** See `QUICKSTART.md`
- **AWS deployment:** See `AWS_DEPLOYMENT.md`
- **API details:** See `README.md`
- **Code walkthrough:** Check inline comments in `app/` files

---

## You're Ready

The app is production-quality code. Everything is there. Just run it, break it, fix it, and learn AWS along the way.

**Start with:**
```bash
docker-compose up -d
```

Then open http://localhost:3000

Enjoy! 🚀
