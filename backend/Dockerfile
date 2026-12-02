FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 APP_ENV=production
WORKDIR /app
COPY requirements.txt ./
RUN pip install -r requirements.txt
COPY app ./app
COPY alembic ./alembic
COPY alembic.ini ./
RUN useradd --system --create-home app && mkdir -p /app/uploads && chown -R app:app /app/uploads
USER app
EXPOSE 4000
# Apply migrations, then start. (Seeding is a separate, explicit step: see docs/DEPLOYMENT_GUIDE.md)
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 4000 --proxy-headers --forwarded-allow-ips='*'"]
