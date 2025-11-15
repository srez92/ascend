export const MAX_RECORDING_TIME = 10000; // 10 seconds in milliseconds

export const getMediaStream = async (): Promise<MediaStream> => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'user',
      },
      audio: false,
    });
    return stream;
  } catch (error) {
    console.error('Error accessing camera:', error);
    throw new Error('Failed to access camera. Please ensure camera permissions are granted.');
  }
};

export const stopMediaStream = (stream: MediaStream | null) => {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
};

export const validateVideoFile = (file: Blob): { valid: boolean; error?: string } => {
  const maxSize = 50 * 1024 * 1024; // 50MB

  if (file.size > maxSize) {
    return { valid: false, error: 'Video file is too large (max 50MB)' };
  }

  const validTypes = ['video/webm', 'video/mp4'];
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid video format. Use WebM or MP4.' };
  }

  return { valid: true };
};

export const formatTime = (milliseconds: number): string => {
  const seconds = Math.floor(milliseconds / 1000);
  return `${seconds}s`;
};
