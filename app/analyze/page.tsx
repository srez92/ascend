'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import VideoRecorder from '@/components/VideoRecorder';
import UploadProgress from '@/components/UploadProgress';
import { uploadVideo } from '@/lib/apiClient';
import { validateVideoFile } from '@/lib/videoUtils';
import Link from 'next/link';

export default function AnalyzePage() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleRecordingComplete = async (videoBlob: Blob) => {
    // Validate video
    const validation = validateVideoFile(videoBlob);
    if (!validation.valid) {
      setError(validation.error || 'Invalid video file');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadStatus('Uploading video...');

    try {
      const response = await uploadVideo(videoBlob);

      if (response.status === 'error') {
        throw new Error(response.error || 'Upload failed');
      }

      setUploadStatus('Upload complete! Redirecting...');

      // Redirect to results page
      setTimeout(() => {
        router.push(`/results/${response.analysisId}`);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload video');
      setUploading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <nav className="mb-8">
          <Link href="/" className="text-xl font-bold text-white hover:text-purple-400 transition-colors">
            ← Back to Home
          </Link>
        </nav>

        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 text-center">
            Record Your Video
          </h1>
          <p className="text-xl text-gray-300 mb-8 text-center">
            10-second video for multi-angle facial analysis
          </p>

          {/* Upload Progress */}
          {uploading ? (
            <UploadProgress status={uploadStatus} />
          ) : (
            <>
              {/* Video Recorder */}
              <VideoRecorder onRecordingComplete={handleRecordingComplete} />

              {/* Error Message */}
              {error && (
                <div className="mt-6 bg-red-500/10 border border-red-500 rounded-lg p-4">
                  <p className="text-red-400">{error}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
