import { NextRequest, NextResponse } from 'next/server';

const PROCESSING_SERVICE_URL = process.env.PROCESSING_SERVICE_URL || 'http://localhost:8000';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const analysisId = params.id;

    if (!analysisId) {
      return NextResponse.json(
        { status: 'error', error: 'Analysis ID required' },
        { status: 400 }
      );
    }

    try {
      const response = await fetch(`${PROCESSING_SERVICE_URL}/status/${analysisId}`);

      if (!response.ok) {
        if (response.status === 404) {
          return NextResponse.json({
            status: 'processing',
          });
        }
        throw new Error(`Processing service error: ${response.statusText}`);
      }

      const result = await response.json();
      return NextResponse.json(result);
    } catch (error) {
      console.error('Error communicating with processing service:', error);

      // For development: return mock data after a delay
      if (process.env.NODE_ENV === 'development') {
        console.warn('Processing service unavailable, returning mock response');

        // Simulate processing by checking if enough time has passed
        // In production, this would come from the processing service
        const mockComplete = Math.random() > 0.7; // 30% chance of completion for testing

        if (mockComplete) {
          return NextResponse.json({
            status: 'complete',
            data: {
              id: analysisId,
              overallRating: 7.5,
              timestamp: new Date().toISOString(),
              features: {
                symmetry: { score: 8.2, notes: 'Good facial symmetry with balanced proportions' },
                jawline: { score: 7.0, notes: 'Well-defined jawline, could benefit from lower body fat' },
                eyeArea: { score: 7.8, notes: 'Good eye spacing and shape, positive canthal tilt' },
                cheekbones: { score: 7.2, notes: 'Moderate cheekbone prominence' },
                faceShape: { score: 7.5, notes: 'Balanced facial structure with good harmony' },
              },
              improvements: [
                { priority: 1, area: 'Body Fat', suggestion: 'Reduce body fat to 12-15% to enhance facial definition and jawline' },
                { priority: 2, area: 'Skincare', suggestion: 'Establish consistent skincare routine for clearer, healthier skin' },
                { priority: 3, area: 'Facial Hair', suggestion: 'Consider facial hair grooming to complement face shape' },
              ],
              thumbnails: {
                frontal: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
                profile: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
              },
            },
          });
        }

        return NextResponse.json({
          status: 'processing',
        });
      }

      throw error;
    }
  } catch (error) {
    console.error('Error fetching status:', error);
    return NextResponse.json(
      { status: 'error', error: error instanceof Error ? error.message : 'Failed to fetch status' },
      { status: 500 }
    );
  }
}
