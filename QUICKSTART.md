# Quick Start Guide - Task Management Application

## 5-Minute Local Setup

### Prerequisites
- Docker & Docker Compose installed
- Git (optional, for cloning)

### Step 1: Clone/Navigate to Repository
```bash
cd aws-solution-architect-labs
```

### Step 2: Start All Services
```bash
docker-compose up -d
```

That's it! Services starting:
- **API Server:** http://localhost:8000
- **Frontend:** http://localhost:3000
- **Database:** localhost:5432 (internal only)

### Step 3: Check Health
```bash
# API health check
curl http://localhost:8000/health

# Should return:
# {"status":"healthy","service":"task-api"}
```

### Step 4: Open Browser
Navigate to **http://localhost:3000**

### Step 5: Create Account & Test
1. Click "Register"
2. Create an account (email, username, password)
3. Login with your credentials
4. Create a task
5. Mark as complete

---

## Common Commands

### View Logs
```bash
# All services
docker-compose logs -f

# Just API
docker-compose logs -f api

# Just Database
docker-compose logs -f postgres
```

### Stop Everything
```bash
docker-compose down
```

### Stop + Clean Data
```bash
docker-compose down -v
```

### Rebuild After Code Changes
```bash
docker-compose up -d --build
```

---

## Database Access (Advanced)

### Connect to PostgreSQL
```bash
# From host machine
psql -h localhost -U devuser -d taskdb

# Or via Docker
docker exec -it task-app-postgres psql -U devuser -d taskdb
```

### View Tables
```sql
\dt
\d users
\d tasks
```

### Sample Queries
```sql
-- List all users
SELECT id, email, username, created_at FROM users;

-- List all tasks
SELECT t.id, t.title, u.email, t.is_completed FROM tasks t
JOIN users u ON t.owner_id = u.id;

-- Tasks by user
SELECT * FROM tasks WHERE owner_id = 1;
```

---

## API Testing (curl/Postman)

### Register User
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "testpass123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'

# Response includes: access_token
# Copy this token for next requests
```

### Create Task
```bash
TOKEN="<your-token-from-login>"

curl -X POST http://localhost:8000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Learn AWS",
    "description": "Complete Week 1 labs"
  }'
```

### List Tasks
```bash
TOKEN="<your-token>"

curl -X GET "http://localhost:8000/api/tasks" \
  -H "Authorization: Bearer $TOKEN"
```

### Update Task
```bash
TOKEN="<your-token>"
TASK_ID=1

curl -X PUT http://localhost:8000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "is_completed": true
  }'
```

### Delete Task
```bash
TOKEN="<your-token>"
TASK_ID=1

curl -X DELETE http://localhost:8000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## Environment Variables

Edit `.env` (copy from `.env.example`):

```env
DB_HOST=postgres          # Database host (docker service name in compose)
DB_PORT=5432             # PostgreSQL port
DB_USER=devuser          # Database user
DB_PASSWORD=devpass123   # Database password
DB_NAME=taskdb           # Database name
JWT_SECRET=your-secret   # Change this in production!
```

---

## Troubleshooting

### Port Already in Use
```bash
# Find what's using the port
lsof -i :3000
lsof -i :8000

# Kill the process
kill -9 <PID>
```

### Database Connection Error
```bash
# Ensure postgres service is healthy
docker-compose ps

# View postgres logs
docker-compose logs postgres

# Restart just the database
docker-compose restart postgres
```

### API not responding
```bash
# Check API logs
docker-compose logs api

# Restart API service
docker-compose restart api
```

### Frontend shows blank page
```bash
# Clear browser cache (Ctrl+Shift+Delete)
# Hard refresh (Ctrl+Shift+R on Windows/Linux, Cmd+Shift+R on Mac)
```

---

## Next Steps (Week 1 AWS Deployment)

Once comfortable with local setup, deploy to AWS:

1. **Create RDS PostgreSQL instance** (aws-solution-architect-labs/AWS_DEPLOYMENT.md)
2. **Build Docker image and push to ECR**
3. **Launch EC2 instance**
4. **Deploy container to EC2**
5. **Configure ALB**
6. **Set up CloudWatch monitoring**

See `AWS_DEPLOYMENT.md` for step-by-step AWS deployment.

---

## Architecture Overview

```
┌─────────────────────────┐
│   Browser               │
│   (http://localhost:3000)
└────────────┬────────────┘
             │
             │ (HTTP)
             │
┌────────────▼──────────────┐
│   Nginx (Frontend)        │
│   Port 3000              │
└────────────┬──────────────┘
             │
             ├─────────────────────────────────────────────┐
             │                                               │
    (Static HTML/JS)                           (HTTP to /api)
             │                                               │
┌────────────▼──────────────┐         ┌────────────────────▼──────┐
│   Frontend Assets         │         │   FastAPI Backend         │
│   (index.html, app.js)    │         │   Port 8000              │
└───────────────────────────┘         └────────────────────┬──────┘
                                                            │
                                               (TCP/5432)   │
                                                            │
                                        ┌───────────────────▼──────┐
                                        │   PostgreSQL Database    │
                                        │   Port 5432             │
                                        └──────────────────────────┘
```

---

## Files Structure

```
aws-solution-architect-labs/
├── app/                    # FastAPI application
│   ├── main.py            # App entry point
│   ├── models.py          # SQLAlchemy models
│   ├── schemas.py         # Pydantic schemas
│   ├── database.py        # DB connection
│   ├── auth.py            # Authentication logic
│   └── routes/
│       ├── users.py       # User endpoints
│       └── tasks.py       # Task endpoints
├── frontend/              # Frontend files
│   ├── index.html         # Main page
│   └── js/
│       └── app.js         # Frontend logic
├── docker-compose.yml     # Docker Compose config
├── Dockerfile             # Docker image definition
├── requirements.txt       # Python dependencies
├── nginx.conf            # Nginx config
├── .env.example          # Environment template
├── README.md             # Full documentation
├── QUICKSTART.md         # This file
└── AWS_DEPLOYMENT.md     # AWS deployment guide
```

---

## Learning Points for Week 1

- ✅ Containerized 3-tier application (frontend, API, database)
- ✅ REST API with authentication (JWT)
- ✅ Database schema and relationships
- ✅ Frontend-to-backend communication
- ✅ Logging and monitoring patterns
- ✅ Environment configuration

**Next:** Deploy this to AWS EC2 + RDS + ALB (see AWS_DEPLOYMENT.md)
