'use client';

import { useState, useRef, useEffect } from 'react';
import { getMediaStream, stopMediaStream, MAX_RECORDING_TIME, formatTime } from '@/lib/videoUtils';

interface VideoRecorderProps {
  onRecordingComplete: (videoBlob: Blob) => void;
}

type RecordingState = 'idle' | 'countdown' | 'recording' | 'preview';

export default function VideoRecorder({ onRecordingComplete }: VideoRecorderProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [countdown, setCountdown] = useState(3);
  const [recordingTime, setRecordingTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      stopMediaStream(streamRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await getMediaStream();
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      return stream;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to access camera');
      throw err;
    }
  };

  const startCountdown = async () => {
    try {
      await startCamera();
      setRecordingState('countdown');
      setCountdown(3);

      // Countdown 3, 2, 1
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownInterval);
            startRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      console.error('Failed to start countdown:', err);
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;

    try {
      chunksRef.current = [];
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: 'video/webm;codecs=vp9',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setRecordingState('preview');

        // Stop camera
        stopMediaStream(streamRef.current);
        streamRef.current = null;
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setRecordingState('recording');
      setRecordingTime(0);

      // Start recording timer
      const startTime = Date.now();
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        setRecordingTime(elapsed);

        if (elapsed >= MAX_RECORDING_TIME) {
          stopRecording();
        }
      }, 100);
    } catch (err) {
      setError('Failed to start recording');
      console.error('Recording error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const handleRetake = () => {
    setRecordedBlob(null);
    setRecordingState('idle');
    setRecordingTime(0);
    setCountdown(3);
  };

  const handleUseRecording = () => {
    if (recordedBlob) {
      onRecordingComplete(recordedBlob);
    }
  };

  const getInstructions = () => {
    switch (recordingState) {
      case 'countdown':
        return `Starting in ${countdown}...`;
      case 'recording':
        return 'Slowly turn your head left, then right';
      case 'preview':
        return 'Preview your recording';
      default:
        return 'Click "Start Recording" to begin';
    }
  };

  return (
    <div className="space-y-6">
      {/* Video Display */}
      <div className="relative bg-slate-800 rounded-lg overflow-hidden aspect-video">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={recordingState !== 'preview'}
          className="w-full h-full object-cover"
          src={recordedBlob ? URL.createObjectURL(recordedBlob) : undefined}
        />

        {/* Countdown Overlay */}
        {recordingState === 'countdown' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="text-9xl font-bold text-white animate-pulse">{countdown}</div>
          </div>
        )}

        {/* Recording Indicator */}
        {recordingState === 'recording' && (
          <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-500 px-4 py-2 rounded-full">
            <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
            <span className="text-white font-semibold">
              {formatTime(MAX_RECORDING_TIME - recordingTime)} remaining
            </span>
          </div>
        )}

        {/* Instructions Overlay */}
        {recordingState !== 'idle' && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
            <div className="bg-black/70 px-6 py-3 rounded-full">
              <p className="text-white font-medium text-center">{getInstructions()}</p>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center gap-4">
        {recordingState === 'idle' && (
          <button
            onClick={startCountdown}
            className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-lg font-semibold px-8 py-3 rounded-full hover:opacity-90 transition-opacity"
          >
            Start Recording
          </button>
        )}

        {recordingState === 'recording' && (
          <button
            onClick={stopRecording}
            className="bg-red-500 text-white text-lg font-semibold px-8 py-3 rounded-full hover:bg-red-600 transition-colors"
          >
            Stop Early
          </button>
        )}

        {recordingState === 'preview' && (
          <>
            <button
              onClick={handleRetake}
              className="bg-slate-600 text-white text-lg font-semibold px-8 py-3 rounded-full hover:bg-slate-700 transition-colors"
            >
              Retake
            </button>
            <button
              onClick={handleUseRecording}
              className="bg-gradient-to-r from-purple-500 to-pink-600 text-white text-lg font-semibold px-8 py-3 rounded-full hover:opacity-90 transition-opacity"
            >
              Analyze Video
            </button>
          </>
        )}
      </div>

      {/* Tips */}
      {recordingState === 'idle' && (
        <div className="bg-slate-800/30 rounded-lg p-6 border border-slate-700">
          <h4 className="text-white font-semibold mb-3">Recording Tips:</h4>
          <ul className="text-gray-400 space-y-2">
            <li>• Ensure good lighting - face the light source</li>
            <li>• Hold phone at eye level, arm's length away</li>
            <li>• Keep a neutral expression</li>
            <li>• Slowly turn your head left, then right during recording</li>
            <li>• The video will automatically stop after 10 seconds</li>
          </ul>
        </div>
      )}
    </div>
  );
}
