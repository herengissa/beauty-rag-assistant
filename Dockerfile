# Beauty-RAG: FastAPI + static HTML/CSS/JS. Build from repository root.

FROM python:3.12-slim-bookworm
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DATA_SOURCES=/app/data/sources
ENV FRONTEND_DIST=/app/static

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/
COPY api/ ./api/
COPY data/sources/ /app/data/sources/
COPY static/ /app/static/

EXPOSE 7860
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "7860"]
