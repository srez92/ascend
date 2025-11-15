const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export interface AnalysisResponse {
  analysisId: string;
  status: 'processing' | 'complete' | 'error';
  data?: AnalysisData;
  error?: string;
}

export interface AnalysisData {
  id: string;
  overallRating: number;
  timestamp: string;
  features: {
    symmetry: { score: number; notes: string };
    jawline: { score: number; notes: string };
    eyeArea: { score: number; notes: string };
    cheekbones: { score: number; notes: string };
    faceShape: { score: number; notes: string };
  };
  improvements: Array<{
    priority: number;
    area: string;
    suggestion: string;
  }>;
  thumbnails: {
    frontal: string;
    profile: string;
  };
}

export const uploadVideo = async (videoBlob: Blob): Promise<AnalysisResponse> => {
  const formData = new FormData();
  formData.append('video', videoBlob, 'recording.webm');

  const response = await fetch(`${API_URL}/api/upload-video`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to upload video');
  }

  return response.json();
};

export const getAnalysisStatus = async (analysisId: string): Promise<AnalysisResponse> => {
  const response = await fetch(`${API_URL}/api/process-status/${analysisId}`);

  if (!response.ok) {
    throw new Error('Failed to fetch analysis status');
  }

  return response.json();
};

export const getAnalysis = async (analysisId: string): Promise<AnalysisData> => {
  const response = await fetch(`${API_URL}/api/get-analysis/${analysisId}`);

  if (!response.ok) {
    throw new Error('Failed to fetch analysis');
  }

  return response.json();
};
