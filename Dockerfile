# Dockerfile for all backend services
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt /app/requirements.txt

# Install Python dependencies
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy entire project
COPY . /app/

# Set PYTHONPATH
ENV PYTHONPATH=/app

# Expose ports for all services
EXPOSE 5000 5001 5002 5003 5004 5005 5006 5007 5008

# Default command (can be overridden by docker-compose)
CMD ["python", "backend/start_all.py"]
