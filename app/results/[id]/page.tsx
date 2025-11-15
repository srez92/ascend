'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAnalysisStatus } from '@/lib/apiClient';
import type { AnalysisData } from '@/lib/apiClient';
import AnalysisResults from '@/components/AnalysisResults';
import LoadingSpinner from '@/components/LoadingSpinner';
import Link from 'next/link';

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const analysisId = params.id as string;

  const [status, setStatus] = useState<'loading' | 'processing' | 'complete' | 'error'>('loading');
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState('Initializing analysis...');

  useEffect(() => {
    if (!analysisId) {
      setError('Invalid analysis ID');
      setStatus('error');
      return;
    }

    const pollStatus = async () => {
      try {
        const response = await getAnalysisStatus(analysisId);

        if (response.status === 'complete' && response.data) {
          setAnalysisData(response.data);
          setStatus('complete');
        } else if (response.status === 'error') {
          setError(response.error || 'Analysis failed');
          setStatus('error');
        } else {
          setStatus('processing');
          updateProcessingStatus();
        }
      } catch (err) {
        console.error('Error polling status:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch analysis status');
        setStatus('error');
      }
    };

    // Initial poll
    pollStatus();

    // Poll every 2 seconds until complete or error
    const interval = setInterval(() => {
      if (status !== 'complete' && status !== 'error') {
        pollStatus();
      } else {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [analysisId, status]);

  const updateProcessingStatus = () => {
    const statuses = [
      'Extracting frames from video...',
      'Detecting facial angles...',
      'Analyzing frontal view...',
      'Analyzing profile views...',
      'Calculating symmetry scores...',
      'Evaluating facial features...',
      'Generating improvement suggestions...',
      'Finalizing analysis...',
    ];

    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    setProcessingStatus(randomStatus);
  };

  if (status === 'error') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <nav className="mb-8">
            <Link href="/" className="text-xl font-bold text-white hover:text-purple-400 transition-colors">
              ← Back to Home
            </Link>
          </nav>

          <div className="max-w-2xl mx-auto">
            <div className="bg-red-500/10 border border-red-500 rounded-lg p-8 text-center">
              <h2 className="text-2xl font-bold text-red-400 mb-4">Analysis Failed</h2>
              <p className="text-gray-300 mb-6">{error}</p>
              <Link
                href="/analyze"
                className="inline-block bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold px-8 py-3 rounded-full hover:opacity-90 transition-opacity"
              >
                Try Again
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'loading' || status === 'processing') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-bold text-white mb-8 text-center">
              Analyzing Your Video
            </h1>

            <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700">
              <div className="flex flex-col items-center">
                <LoadingSpinner />
                <p className="text-white text-lg font-semibold mt-6">{processingStatus}</p>
                <p className="text-gray-400 mt-2">This usually takes 30-60 seconds</p>
              </div>

              {/* Processing Steps */}
              <div className="mt-8 space-y-3">
                {[
                  'Extracting frames',
                  'Detecting angles',
                  'Analyzing features',
                  'Generating report',
                ].map((step, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></div>
                    </div>
                    <span className="text-gray-300">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <nav className="mb-8 flex justify-between items-center">
          <Link href="/" className="text-xl font-bold text-white hover:text-purple-400 transition-colors">
            ← Back to Home
          </Link>
          <Link
            href="/analyze"
            className="bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold px-6 py-2 rounded-full hover:opacity-90 transition-opacity"
          >
            New Analysis
          </Link>
        </nav>

        <h1 className="text-4xl md:text-5xl font-bold text-white mb-8 text-center">
          Your Analysis Results
        </h1>

        {analysisData && <AnalysisResults analysis={analysisData} />}
      </div>
    </main>
  );
}
