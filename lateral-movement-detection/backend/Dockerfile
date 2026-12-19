# Backend Dockerfile (FastAPI + ML Models)
FROM python:3.12-slim

WORKDIR /app

# Install system utilities for network observation (iproute2, ping, net-tools)
RUN apt-get update && apt-get install -y --no-install-recommends \
    iputils-ping \
    net-tools \
    iproute2 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code and pre-trained ML models
COPY app/ ./app/
COPY ml_pipeline/ ./ml_pipeline/

EXPOSE 8080
EXPOSE 4455

# Run Uvicorn server on port 8080
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
