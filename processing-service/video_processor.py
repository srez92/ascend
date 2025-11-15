import cv2
import numpy as np
from typing import List, Dict, Tuple
import os
from pathlib import Path


class VideoProcessor:
    def __init__(self):
        self.target_frames = 30  # Extract ~30 frames from video
        self.min_quality_threshold = 100  # Laplacian variance threshold for blur detection

    def extract_frames(self, video_path: str) -> List[np.ndarray]:
        """
        Extract evenly spaced frames from video.
        Filters out blurry frames using Laplacian variance.
        """
        if not os.path.exists(video_path):
            raise FileNotFoundError(f"Video file not found: {video_path}")

        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Failed to open video: {video_path}")

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        duration = total_frames / fps if fps > 0 else 0

        print(f"Video info: {total_frames} frames, {fps:.2f} fps, {duration:.2f}s duration")

        # Calculate frame interval
        interval = max(1, total_frames // self.target_frames)

        frames = []
        frame_count = 0

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            # Extract frames at intervals
            if frame_count % interval == 0:
                # Check if frame is blurry
                if self._is_frame_sharp(frame):
                    frames.append(frame)

            frame_count += 1

        cap.release()

        print(f"Extracted {len(frames)} sharp frames from {total_frames} total frames")

        return frames

    def _is_frame_sharp(self, frame: np.ndarray) -> bool:
        """
        Check if frame is sharp using Laplacian variance.
        Returns True if frame is not blurry.
        """
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        return laplacian_var > self.min_quality_threshold

    def detect_angles(self, frames: List[np.ndarray], landmarks_list: List) -> Dict[str, Tuple[np.ndarray, int]]:
        """
        Categorize frames by head angle using MediaPipe landmarks.
        Returns best frame from each angle category with frame index.

        Args:
            frames: List of video frames
            landmarks_list: List of facial landmarks from MediaPipe for each frame

        Returns:
            Dict mapping angle category to (frame, frame_index) tuple
        """
        angle_frames = {
            'frontal': [],
            'left_profile': [],
            'right_profile': [],
            'left_three_quarter': [],
            'right_three_quarter': []
        }

        for idx, (frame, landmarks) in enumerate(zip(frames, landmarks_list)):
            if landmarks is None:
                continue

            # Calculate head yaw angle from landmarks
            yaw = self._calculate_yaw(landmarks)

            # Categorize by angle
            if -15 <= yaw <= 15:
                angle_frames['frontal'].append((frame, idx, abs(yaw)))
            elif 60 <= yaw <= 90:
                angle_frames['left_profile'].append((frame, idx, abs(yaw - 75)))
            elif -90 <= yaw <= -60:
                angle_frames['right_profile'].append((frame, idx, abs(yaw + 75)))
            elif 30 <= yaw < 60:
                angle_frames['left_three_quarter'].append((frame, idx, abs(yaw - 45)))
            elif -60 < yaw <= -30:
                angle_frames['right_three_quarter'].append((frame, idx, abs(yaw + 45)))

        # Select best frame from each category (closest to ideal angle)
        best_frames = {}
        for angle, frame_list in angle_frames.items():
            if frame_list:
                # Sort by deviation from ideal angle (3rd element)
                frame_list.sort(key=lambda x: x[2])
                best_frame, frame_idx, _ = frame_list[0]
                best_frames[angle] = (best_frame, frame_idx)

        print(f"Detected angles: {list(best_frames.keys())}")
        return best_frames

    def _calculate_yaw(self, landmarks) -> float:
        """
        Calculate head yaw (left/right rotation) from facial landmarks.
        Positive = turned left, Negative = turned right.
        """
        # Use nose tip and face outline points to estimate yaw
        # MediaPipe landmark indices:
        # 1: nose tip
        # 234: left face outline
        # 454: right face outline

        nose_tip = landmarks.landmark[1]
        left_face = landmarks.landmark[234]
        right_face = landmarks.landmark[454]

        # Calculate distance ratio
        left_dist = abs(nose_tip.x - left_face.x)
        right_dist = abs(nose_tip.x - right_face.x)

        # Estimate yaw angle based on ratio
        if left_dist + right_dist == 0:
            return 0

        ratio = (left_dist - right_dist) / (left_dist + right_dist)
        yaw = ratio * 90  # Scale to degrees

        return yaw

    def save_frame_as_base64(self, frame: np.ndarray) -> str:
        """Convert frame to base64 string for JSON serialization."""
        import base64
        from io import BytesIO
        from PIL import Image

        # Convert BGR to RGB
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        pil_image = Image.fromarray(frame_rgb)

        # Resize to reasonable size (max 400px)
        pil_image.thumbnail((400, 400), Image.Resampling.LANCZOS)

        # Convert to base64
        buffer = BytesIO()
        pil_image.save(buffer, format="JPEG", quality=85)
        img_str = base64.b64encode(buffer.getvalue()).decode()

        return f"data:image/jpeg;base64,{img_str}"
