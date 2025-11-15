import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';

const PROCESSING_SERVICE_URL = process.env.PROCESSING_SERVICE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const videoFile = formData.get('video') as File;

    if (!videoFile) {
      return NextResponse.json(
        { status: 'error', error: 'No video file provided' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (videoFile.size > maxSize) {
      return NextResponse.json(
        { status: 'error', error: 'Video file too large (max 50MB)' },
        { status: 400 }
      );
    }

    // Validate file type
    const validTypes = ['video/webm', 'video/mp4'];
    if (!validTypes.includes(videoFile.type)) {
      return NextResponse.json(
        { status: 'error', error: 'Invalid video format. Use WebM or MP4.' },
        { status: 400 }
      );
    }

    // Generate unique analysis ID
    const analysisId = randomBytes(16).toString('hex');

    // Forward to Python processing service
    const processingFormData = new FormData();
    processingFormData.append('video', videoFile);
    processingFormData.append('analysis_id', analysisId);

    try {
      const response = await fetch(`${PROCESSING_SERVICE_URL}/analyze-video`, {
        method: 'POST',
        body: processingFormData,
      });

      if (!response.ok) {
        throw new Error(`Processing service error: ${response.statusText}`);
      }

      const result = await response.json();

      return NextResponse.json({
        analysisId: result.analysis_id || analysisId,
        status: 'processing',
      });
    } catch (error) {
      console.error('Error communicating with processing service:', error);

      // For development: return a mock response if processing service is not available
      if (process.env.NODE_ENV === 'development') {
        console.warn('Processing service unavailable, returning mock response');
        return NextResponse.json({
          analysisId,
          status: 'processing',
        });
      }

      throw error;
    }
  } catch (error) {
    console.error('Error uploading video:', error);
    return NextResponse.json(
      { status: 'error', error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
