.PHONY: help install dev test lint format clean db-migrate db-downgrade

help:
	@echo "Available commands:"
	@echo "  make install       - Install dependencies"
	@echo "  make dev           - Run development server"
	@echo "  make test          - Run tests"
	@echo "  make test-cov      - Run tests with coverage"
	@echo "  make lint          - Lint code"
	@echo "  make format        - Format code"
	@echo "  make clean         - Clean up cache files"
	@echo "  make db-migrate    - Run database migrations"
	@echo "  make docker-up     - Start Docker containers"
	@echo "  make docker-down   - Stop Docker containers"

install:
	pip install -r requirements.txt

dev:
	source venv/bin/activate && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test:
	source venv/bin/activate && pytest

test-cov:
	source venv/bin/activate && pytest --cov=app --cov-report=html

lint:
	source venv/bin/activate && flake8 app/

format:
	source venv/bin/activate && black app/

clean:
	find . -type d -name __pycache__ -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
	rm -rf .pytest_cache .coverage htmlcov

db-migrate:
	source venv/bin/activate && alembic upgrade head

db-downgrade:
	source venv/bin/activate && alembic downgrade -1

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down
