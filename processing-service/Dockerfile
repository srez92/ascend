# Use Python 3.11 slim image
FROM python:3.11-slim

# Install system dependencies for OpenCV and MediaPipe
RUN apt-get update && apt-get install -y \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    libgstreamer1.0-0 \
    libgstreamer-plugins-base1.0-0 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements first for better caching
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create temp directory for videos
RUN mkdir -p /tmp/videos

# Expose port
EXPOSE 8000

# Set environment variables
ENV PORT=8000
ENV TEMP_STORAGE_PATH=/tmp/videos
ENV MAX_VIDEO_SIZE_MB=50

# Run the application
CMD ["python", "main.py"]
