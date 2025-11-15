from fastapi import FastAPI, UploadFile, File, Form, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
import tempfile
from pathlib import Path
from datetime import datetime
from typing import Dict, Optional
import asyncio
from dotenv import load_dotenv

from video_processor import VideoProcessor
from facial_analyzer import FacialAnalyzer

# Load environment variables
load_dotenv()

app = FastAPI(title="Luxe Video Analyzer Processing Service")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for analysis results
# In production, use Redis or a database
analysis_storage: Dict[str, Dict] = {}


@app.get("/")
async def root():
    return {"message": "Luxe Video Analyzer Processing Service", "status": "running"}


@app.post("/analyze-video")
async def analyze_video(
    background_tasks: BackgroundTasks,
    video: UploadFile = File(...),
    analysis_id: str = Form(...)
):
    """
    Receive video file and start analysis in background.
    """
    # Validate file
    if not video.content_type or not video.content_type.startswith('video/'):
        raise HTTPException(status_code=400, detail="Invalid file type. Must be a video file.")

    # Check file size
    max_size = int(os.getenv('MAX_VIDEO_SIZE_MB', 50)) * 1024 * 1024
    contents = await video.read()
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large. Max size: {max_size / 1024 / 1024}MB")

    # Save video temporarily
    temp_dir = Path(os.getenv('TEMP_STORAGE_PATH', '/tmp/videos'))
    temp_dir.mkdir(parents=True, exist_ok=True)

    video_path = temp_dir / f"{analysis_id}.webm"

    try:
        with open(video_path, 'wb') as f:
            f.write(contents)

        # Initialize analysis status
        analysis_storage[analysis_id] = {
            'status': 'processing',
            'started_at': datetime.now().isoformat()
        }

        # Start processing in background
        background_tasks.add_task(process_video_pipeline, str(video_path), analysis_id)

        return {
            "analysis_id": analysis_id,
            "status": "processing",
            "message": "Video uploaded successfully. Processing started."
        }

    except Exception as e:
        # Cleanup on error
        if video_path.exists():
            video_path.unlink()
        raise HTTPException(status_code=500, detail=f"Failed to process video: {str(e)}")


@app.get("/status/{analysis_id}")
async def get_status(analysis_id: str):
    """
    Check the status of an analysis.
    """
    if analysis_id not in analysis_storage:
        raise HTTPException(status_code=404, detail="Analysis not found")

    result = analysis_storage[analysis_id]

    if result['status'] == 'complete':
        return {
            'status': 'complete',
            'data': result.get('data')
        }
    elif result['status'] == 'error':
        return {
            'status': 'error',
            'error': result.get('error', 'Unknown error occurred')
        }
    else:
        return {
            'status': 'processing'
        }


@app.get("/analysis/{analysis_id}")
async def get_analysis(analysis_id: str):
    """
    Retrieve completed analysis results.
    """
    if analysis_id not in analysis_storage:
        raise HTTPException(status_code=404, detail="Analysis not found")

    result = analysis_storage[analysis_id]

    if result['status'] != 'complete':
        raise HTTPException(status_code=400, detail=f"Analysis not complete. Status: {result['status']}")

    return result.get('data')


async def process_video_pipeline(video_path: str, analysis_id: str):
    """
    Main video processing pipeline.
    Runs in background to process video and generate analysis.
    """
    try:
        print(f"Starting analysis for {analysis_id}")

        # Initialize processors
        video_processor = VideoProcessor()
        facial_analyzer = FacialAnalyzer()

        # Step 1: Extract frames
        print("Extracting frames...")
        frames = video_processor.extract_frames(video_path)

        if not frames:
            raise ValueError("No frames could be extracted from video")

        # Step 2: Process frames with MediaPipe to get landmarks
        print("Detecting facial landmarks...")
        landmarks_list = facial_analyzer.process_frames(frames)

        # Step 3: Detect angles
        print("Detecting head angles...")
        angle_frames = video_processor.detect_angles(frames, landmarks_list)

        if not angle_frames:
            raise ValueError("No facial angles detected in video")

        # Step 4: Analyze facial features
        print("Analyzing facial features...")
        analysis = facial_analyzer.analyze_multi_angle(angle_frames, landmarks_list)

        # Step 5: Generate improvement suggestions
        print("Generating improvement suggestions...")
        improvements = facial_analyzer.generate_improvements(analysis)

        # Step 6: Generate thumbnails
        print("Generating thumbnails...")
        thumbnails = {}
        if 'frontal' in angle_frames:
            frame, _ = angle_frames['frontal']
            thumbnails['frontal'] = video_processor.save_frame_as_base64(frame)
        else:
            # Use first available frame
            first_angle = list(angle_frames.keys())[0]
            frame, _ = angle_frames[first_angle]
            thumbnails['frontal'] = video_processor.save_frame_as_base64(frame)

        if 'left_profile' in angle_frames:
            frame, _ = angle_frames['left_profile']
            thumbnails['profile'] = video_processor.save_frame_as_base64(frame)
        elif 'right_profile' in angle_frames:
            frame, _ = angle_frames['right_profile']
            thumbnails['profile'] = video_processor.save_frame_as_base64(frame)
        else:
            thumbnails['profile'] = thumbnails['frontal']  # Fallback

        # Prepare final result
        result = {
            'id': analysis_id,
            'overallRating': analysis['overall_rating'],
            'timestamp': datetime.now().isoformat(),
            'features': analysis['features'],
            'improvements': improvements,
            'thumbnails': thumbnails
        }

        # Store result
        analysis_storage[analysis_id] = {
            'status': 'complete',
            'data': result,
            'completed_at': datetime.now().isoformat()
        }

        print(f"Analysis complete for {analysis_id}: {analysis['overall_rating']}/10")

    except Exception as e:
        print(f"Error processing video {analysis_id}: {str(e)}")
        import traceback
        traceback.print_exc()

        analysis_storage[analysis_id] = {
            'status': 'error',
            'error': str(e),
            'failed_at': datetime.now().isoformat()
        }

    finally:
        # Cleanup: delete video file
        try:
            if os.path.exists(video_path):
                os.remove(video_path)
                print(f"Cleaned up video file: {video_path}")
        except Exception as e:
            print(f"Error cleaning up video file: {e}")


if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
