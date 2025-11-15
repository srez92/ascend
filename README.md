# Luxe Video Analyzer

A web application that analyzes facial features from a 10-second video, providing ratings and improvement suggestions based on multiple angles.

## Features

- 📹 **Video Recording**: 10-second video capture with real-time guidance
- 🔍 **Multi-Angle Analysis**: Analyzes frontal, profile, and three-quarter views
- 📊 **Detailed Rating**: Overall rating plus individual feature scores
- 💡 **Improvement Suggestions**: Prioritized suggestions for facial enhancement
- 🎨 **Modern UI**: Clean, responsive interface built with Next.js and Tailwind CSS

## Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **MediaRecorder API** for video capture

### Backend
- **Next.js API Routes** for frontend API
- **Python FastAPI** for video processing
- **OpenCV** for video frame extraction
- **MediaPipe** for facial landmark detection

## Project Structure

```
luxe-video-analyzer/
├── app/                          # Next.js app directory
│   ├── api/                      # API routes
│   │   ├── upload-video/
│   │   ├── process-status/[id]/
│   │   └── get-analysis/[id]/
│   ├── analyze/                  # Video recording page
│   ├── results/[id]/            # Results page
│   ├── layout.tsx
│   ├── page.tsx                 # Landing page
│   └── globals.css
├── components/                   # React components
│   ├── VideoRecorder.tsx
│   ├── AnalysisResults.tsx
│   ├── LoadingSpinner.tsx
│   └── UploadProgress.tsx
├── lib/                         # Utility functions
│   ├── apiClient.ts
│   └── videoUtils.ts
├── processing-service/          # Python processing service
│   ├── main.py                  # FastAPI application
│   ├── video_processor.py       # Frame extraction
│   ├── facial_analyzer.py       # Facial analysis
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.mjs
```

## Getting Started

### Prerequisites

- **Node.js** 18+ and npm/yarn
- **Python** 3.11+
- **Docker** (optional, for containerized deployment)

### Installation

#### 1. Install Frontend Dependencies

```bash
npm install
```

#### 2. Install Python Processing Service

```bash
cd processing-service
pip install -r requirements.txt
```

### Running the Application

#### Development Mode

**Terminal 1 - Start the Python Processing Service:**

```bash
cd processing-service
python main.py
```

The processing service will run on `http://localhost:8000`

**Terminal 2 - Start the Next.js Frontend:**

```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

#### Using Docker (Processing Service)

```bash
cd processing-service
docker build -t luxe-analyzer-processor .
docker run -p 8000:8000 luxe-analyzer-processor
```

### Environment Variables

#### Frontend (`.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
PROCESSING_SERVICE_URL=http://localhost:8000
```

#### Processing Service (`processing-service/.env`)

```env
PORT=8000
MAX_VIDEO_SIZE_MB=50
TEMP_STORAGE_PATH=/tmp/videos
```

## How It Works

### 1. Video Capture Flow

1. User navigates to `/analyze`
2. Click "Start Recording" to begin
3. 3-second countdown
4. 10-second recording with on-screen instructions
5. Preview recorded video
6. Click "Analyze Video" to upload

### 2. Processing Pipeline

1. **Upload**: Video sent to Next.js API route
2. **Forward**: API route forwards to Python processing service
3. **Extract Frames**: Extract ~30 frames from video
4. **Detect Angles**: Categorize frames by head angle (frontal, profile, etc.)
5. **Analyze Features**: Run MediaPipe facial analysis on each angle
6. **Calculate Scores**: Generate feature scores and overall rating
7. **Generate Suggestions**: Create prioritized improvement list
8. **Return Results**: Send analysis back to frontend

### 3. Analysis Categories

- **Symmetry**: Facial balance and proportions
- **Jawline**: Definition and angle
- **Eye Area**: Spacing and shape
- **Cheekbones**: Prominence and definition
- **Face Shape**: Overall harmony and ratios

### 4. Scoring System

- Ratings are on a 1-10 scale
- Overall rating is weighted average of features:
  - Symmetry: 25%
  - Jawline: 20%
  - Eye Area: 20%
  - Face Shape: 20%
  - Cheekbones: 15%
- Multi-angle consistency bonus/penalty applied

## API Endpoints

### Frontend API Routes

- `POST /api/upload-video` - Upload video for analysis
- `GET /api/process-status/[id]` - Check analysis status
- `GET /api/get-analysis/[id]` - Retrieve completed analysis

### Processing Service API

- `POST /analyze-video` - Start video analysis
- `GET /status/{analysis_id}` - Get analysis status
- `GET /analysis/{analysis_id}` - Get completed analysis

## Deployment

### Frontend (Vercel)

1. Connect repository to Vercel
2. Set environment variable: `PROCESSING_SERVICE_URL`
3. Deploy

### Processing Service (Railway/Render)

1. Use provided Dockerfile
2. Set environment variables
3. Deploy with at least 1GB RAM

Alternatively, deploy to:
- **AWS ECS/Fargate**
- **Google Cloud Run**
- **Azure Container Instances**

## Development Notes

- The frontend includes mock responses when the processing service is unavailable (development mode)
- In-memory storage is used for analysis results (use Redis/database in production)
- Video files are automatically cleaned up after processing
- CORS is enabled for all origins in development (restrict in production)

## Testing Checklist

- [ ] Video records for exactly 10 seconds
- [ ] Video uploads successfully
- [ ] Processing completes without errors
- [ ] Handles multiple angles (user turns head)
- [ ] Handles single angle (user doesn't turn head)
- [ ] Results page updates when processing done
- [ ] Works on mobile Safari
- [ ] Works on Chrome desktop
- [ ] Error handling for camera permission denied
- [ ] Error handling for upload failures

## Key Advantages

✅ **Can't game the system** - Multiple angles prevent cherry-picking best angle
✅ **More accurate** - Multiple data points vs single photo
✅ **Profile matters** - Side view crucial for attractiveness
✅ **Consistency check** - High rating only if good from all angles

## Future Enhancements (Phase 2)

- [ ] Save analysis history
- [ ] Track improvements over time
- [ ] Detailed feature breakdown with visualizations
- [ ] Export PDF reports
- [ ] Before/after comparisons
- [ ] Progress tracking dashboard

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
