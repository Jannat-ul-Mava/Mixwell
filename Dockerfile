# Builds the React frontend, then runs the FastAPI backend, which serves the built site too.
# The folder layout mirrors the repo (backend/ and frontend/dist/ side by side),
# so any relative path the backend uses to find frontend/dist keeps working.

# ---- 1. build the frontend ----
FROM node:22-alpine AS web
WORKDIR /repo/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2. run the backend ----
FROM python:3.12-slim
WORKDIR /repo/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=web /repo/frontend/dist /repo/frontend/dist

ENV PORT=8000
EXPOSE 8000
# --proxy-headers lets the per-client rate limit see the visitor's real IP behind the host's proxy
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers --forwarded-allow-ips='*'"]
