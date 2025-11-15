import mediapipe as mp
import numpy as np
import cv2
from typing import Dict, List, Tuple, Optional


class FacialAnalyzer:
    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
        )

    def process_frames(self, frames: List[np.ndarray]) -> List:
        """
        Process all frames to extract facial landmarks.
        Returns list of landmarks (or None for frames without detected faces).
        """
        landmarks_list = []

        for frame in frames:
            # Convert BGR to RGB
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

            # Process with MediaPipe
            results = self.face_mesh.process(rgb_frame)

            if results.multi_face_landmarks:
                landmarks_list.append(results.multi_face_landmarks[0])
            else:
                landmarks_list.append(None)

        return landmarks_list

    def analyze_multi_angle(self, angle_frames: Dict[str, Tuple[np.ndarray, int]], all_landmarks: List) -> Dict:
        """
        Analyze facial features from multiple angles.

        Args:
            angle_frames: Dict mapping angle category to (frame, frame_index) tuple
            all_landmarks: List of all landmarks from processed frames

        Returns:
            Dict containing analysis results
        """
        analysis = {
            'features': {},
            'angle_scores': {},
        }

        # Analyze frontal view if available
        if 'frontal' in angle_frames:
            frame, frame_idx = angle_frames['frontal']
            landmarks = all_landmarks[frame_idx]
            if landmarks:
                analysis['features']['symmetry'] = self._analyze_symmetry(landmarks)
                analysis['features']['eyeArea'] = self._analyze_eye_area(landmarks)
                analysis['features']['faceShape'] = self._analyze_face_shape(landmarks)
                analysis['angle_scores']['frontal'] = self._calculate_frontal_score(landmarks)

        # Analyze profile views
        profile_scores = []
        for profile_key in ['left_profile', 'right_profile']:
            if profile_key in angle_frames:
                frame, frame_idx = angle_frames[profile_key]
                landmarks = all_landmarks[frame_idx]
                if landmarks:
                    jawline_score = self._analyze_jawline(landmarks, is_profile=True)
                    cheekbone_score = self._analyze_cheekbones(landmarks)
                    profile_score = (jawline_score['score'] + cheekbone_score['score']) / 2
                    profile_scores.append(profile_score)
                    analysis['angle_scores'][profile_key] = profile_score

        # Combine profile analyses
        if profile_scores:
            avg_profile_score = sum(profile_scores) / len(profile_scores)
            analysis['features']['jawline'] = self._analyze_jawline(
                all_landmarks[angle_frames.get('frontal', angle_frames.get('left_profile', ('', 0)))[1]]
                if 'frontal' in angle_frames or 'left_profile' in angle_frames else None
            )
            analysis['features']['cheekbones'] = self._analyze_cheekbones(
                all_landmarks[angle_frames.get('frontal', angle_frames.get('left_profile', ('', 0)))[1]]
                if 'frontal' in angle_frames or 'left_profile' in angle_frames else None
            )
        else:
            # Fallback to frontal analysis if no profile views
            if 'frontal' in angle_frames:
                frame, frame_idx = angle_frames['frontal']
                landmarks = all_landmarks[frame_idx]
                if landmarks:
                    analysis['features']['jawline'] = self._analyze_jawline(landmarks, is_profile=False)
                    analysis['features']['cheekbones'] = self._analyze_cheekbones(landmarks)

        # Calculate overall rating
        analysis['overall_rating'] = self._calculate_overall_rating(analysis)

        return analysis

    def _analyze_symmetry(self, landmarks) -> Dict[str, any]:
        """Analyze facial symmetry from frontal view."""
        # Compare left and right side distances
        # Landmarks: 234 (left), 454 (right), 1 (nose)

        nose = np.array([landmarks.landmark[1].x, landmarks.landmark[1].y])
        left_points = [234, 227, 116]  # Left face outline
        right_points = [454, 447, 345]  # Right face outline

        asymmetry_scores = []
        for left_idx, right_idx in zip(left_points, right_points):
            left = np.array([landmarks.landmark[left_idx].x, landmarks.landmark[left_idx].y])
            right = np.array([landmarks.landmark[right_idx].x, landmarks.landmark[right_idx].y])

            left_dist = np.linalg.norm(left - nose)
            right_dist = np.linalg.norm(right - nose)

            # Calculate symmetry (1 = perfect, 0 = very asymmetric)
            symmetry = 1 - abs(left_dist - right_dist) / max(left_dist, right_dist)
            asymmetry_scores.append(symmetry)

        avg_symmetry = sum(asymmetry_scores) / len(asymmetry_scores)
        score = avg_symmetry * 10  # Scale to 0-10

        return {
            'score': round(score, 1),
            'notes': self._get_symmetry_notes(score)
        }

    def _analyze_jawline(self, landmarks, is_profile: bool = False) -> Dict[str, any]:
        """Analyze jawline definition and angle."""
        if landmarks is None:
            return {'score': 5.0, 'notes': 'Unable to analyze jawline from available angles'}

        # Jawline landmarks: 172, 136, 150 (right), 397, 365, 379 (left)
        # Gonial angle estimation
        jaw_points = [172, 136, 150, 397, 365, 379]
        jaw_coords = []

        for idx in jaw_points:
            point = landmarks.landmark[idx]
            jaw_coords.append([point.x, point.y])

        jaw_coords = np.array(jaw_coords)

        # Calculate vertical variation (sharper jawline = less variation)
        y_variance = np.var(jaw_coords[:, 1])

        # Score based on definition (lower variance = better defined)
        # Typical range: 0.0001 to 0.001
        score = max(3.0, min(9.5, 9.5 - (y_variance * 10000)))

        return {
            'score': round(score, 1),
            'notes': self._get_jawline_notes(score)
        }

    def _analyze_eye_area(self, landmarks) -> Dict[str, any]:
        """Analyze eye area including spacing and shape."""
        # Eye landmarks
        left_eye_indices = [33, 133, 160, 159, 158, 157, 173]
        right_eye_indices = [362, 263, 387, 386, 385, 384, 398]

        # Calculate eye aspect ratio
        def eye_aspect_ratio(eye_indices):
            points = [landmarks.landmark[i] for i in eye_indices]
            coords = np.array([[p.x, p.y] for p in points])

            # Vertical distances
            vertical1 = np.linalg.norm(coords[1] - coords[5])
            vertical2 = np.linalg.norm(coords[2] - coords[4])

            # Horizontal distance
            horizontal = np.linalg.norm(coords[0] - coords[3])

            ear = (vertical1 + vertical2) / (2.0 * horizontal)
            return ear

        left_ear = eye_aspect_ratio(left_eye_indices)
        right_ear = eye_aspect_ratio(right_eye_indices)
        avg_ear = (left_ear + right_ear) / 2

        # Score based on ideal EAR (around 0.25-0.35)
        ideal_ear = 0.30
        deviation = abs(avg_ear - ideal_ear)
        score = max(4.0, min(9.5, 9.5 - (deviation * 20)))

        return {
            'score': round(score, 1),
            'notes': self._get_eye_area_notes(score)
        }

    def _analyze_cheekbones(self, landmarks) -> Dict[str, any]:
        """Analyze cheekbone prominence."""
        if landmarks is None:
            return {'score': 5.0, 'notes': 'Unable to analyze cheekbones from available angles'}

        # Cheekbone landmarks: 266 (left), 36 (right)
        left_cheek = landmarks.landmark[266]
        right_cheek = landmarks.landmark[36]
        nose_bridge = landmarks.landmark[6]

        # Calculate prominence (distance from nose bridge)
        left_prominence = abs(left_cheek.z - nose_bridge.z)
        right_prominence = abs(right_cheek.z - nose_bridge.z)
        avg_prominence = (left_prominence + right_prominence) / 2

        # Score based on prominence (typical range: 0.01 to 0.05)
        score = max(4.0, min(9.5, 5.0 + (avg_prominence * 100)))

        return {
            'score': round(score, 1),
            'notes': self._get_cheekbone_notes(score)
        }

    def _analyze_face_shape(self, landmarks) -> Dict[str, any]:
        """Analyze overall face shape and harmony."""
        # Calculate face ratios
        # Width to height ratio
        left_face = landmarks.landmark[234]
        right_face = landmarks.landmark[454]
        top_face = landmarks.landmark[10]
        bottom_face = landmarks.landmark[152]

        width = abs(right_face.x - left_face.x)
        height = abs(bottom_face.y - top_face.y)

        ratio = width / height if height > 0 else 1

        # Ideal ratio is around 0.7-0.75 (golden ratio adjacent)
        ideal_ratio = 0.72
        deviation = abs(ratio - ideal_ratio)

        score = max(5.0, min(9.5, 9.5 - (deviation * 10)))

        return {
            'score': round(score, 1),
            'notes': self._get_face_shape_notes(score)
        }

    def _calculate_frontal_score(self, landmarks) -> float:
        """Calculate score specifically for frontal view."""
        symmetry = self._analyze_symmetry(landmarks)
        eye_area = self._analyze_eye_area(landmarks)
        face_shape = self._analyze_face_shape(landmarks)

        score = (symmetry['score'] * 0.4 + eye_area['score'] * 0.3 + face_shape['score'] * 0.3)
        return score

    def _calculate_overall_rating(self, analysis: Dict) -> float:
        """Calculate weighted overall rating from all features."""
        features = analysis.get('features', {})

        if not features:
            return 5.0

        weights = {
            'symmetry': 0.25,
            'jawline': 0.20,
            'eyeArea': 0.20,
            'cheekbones': 0.15,
            'faceShape': 0.20,
        }

        total_score = 0
        total_weight = 0

        for feature, weight in weights.items():
            if feature in features and 'score' in features[feature]:
                total_score += features[feature]['score'] * weight
                total_weight += weight

        overall = total_score / total_weight if total_weight > 0 else 5.0

        # Adjust for multi-angle consistency
        if 'angle_scores' in analysis and len(analysis['angle_scores']) > 1:
            scores = list(analysis['angle_scores'].values())
            variance = np.var(scores)
            # Penalize high variance (inconsistent across angles)
            consistency_penalty = min(1.0, variance / 2)
            overall -= consistency_penalty

        return round(max(1.0, min(10.0, overall)), 1)

    # Helper methods for generating notes
    def _get_symmetry_notes(self, score: float) -> str:
        if score >= 8.5:
            return "Excellent facial symmetry with well-balanced proportions"
        elif score >= 7.0:
            return "Good facial symmetry with balanced proportions"
        elif score >= 5.5:
            return "Moderate facial symmetry, minor asymmetries present"
        else:
            return "Noticeable facial asymmetry, consider orthodontic or postural corrections"

    def _get_jawline_notes(self, score: float) -> str:
        if score >= 8.0:
            return "Well-defined, sharp jawline with excellent definition"
        elif score >= 6.5:
            return "Good jawline definition, could benefit from lower body fat percentage"
        elif score >= 5.0:
            return "Moderate jawline definition, focus on mewing and body fat reduction"
        else:
            return "Weak jawline definition, consider mewing, body fat reduction, and potential surgical options"

    def _get_eye_area_notes(self, score: float) -> str:
        if score >= 8.0:
            return "Excellent eye area with ideal spacing and positive features"
        elif score >= 6.5:
            return "Good eye area with balanced proportions"
        elif score >= 5.0:
            return "Average eye area, consider grooming and skincare improvements"
        else:
            return "Eye area could be improved with better sleep, skincare, and grooming"

    def _get_cheekbone_notes(self, score: float) -> str:
        if score >= 7.5:
            return "Prominent, well-defined cheekbones"
        elif score >= 6.0:
            return "Moderate cheekbone prominence"
        else:
            return "Lower cheekbone prominence, body fat reduction may help"

    def _get_face_shape_notes(self, score: float) -> str:
        if score >= 8.0:
            return "Excellent facial harmony and balanced structure"
        elif score >= 6.5:
            return "Good facial proportions with balanced structure"
        else:
            return "Facial proportions could be improved with styling and grooming"

    def generate_improvements(self, analysis: Dict) -> List[Dict]:
        """Generate prioritized improvement suggestions based on analysis."""
        improvements = []
        features = analysis.get('features', {})

        # Analyze each feature and suggest improvements
        priority = 1

        # Jawline improvements
        if 'jawline' in features and features['jawline']['score'] < 7.0:
            improvements.append({
                'priority': priority,
                'area': 'Jawline Definition',
                'suggestion': 'Practice mewing (proper tongue posture), reduce body fat to 10-15%, and maintain good neck posture'
            })
            priority += 1

        # Body fat (general improvement)
        if any(features.get(f, {}).get('score', 10) < 6.5 for f in ['jawline', 'cheekbones']):
            improvements.append({
                'priority': priority,
                'area': 'Body Fat Percentage',
                'suggestion': 'Reduce body fat through caloric deficit and strength training to enhance facial definition'
            })
            priority += 1

        # Symmetry improvements
        if 'symmetry' in features and features['symmetry']['score'] < 7.0:
            improvements.append({
                'priority': priority,
                'area': 'Facial Symmetry',
                'suggestion': 'Check for postural imbalances, chew evenly on both sides, consider orthodontic evaluation'
            })
            priority += 1

        # Skin and grooming
        improvements.append({
            'priority': priority,
            'area': 'Skincare & Grooming',
            'suggestion': 'Establish consistent skincare routine: cleanser, moisturizer, sunscreen. Consider dermatologist consultation for specific concerns'
        })
        priority += 1

        # Eye area
        if 'eyeArea' in features and features['eyeArea']['score'] < 7.0:
            improvements.append({
                'priority': priority,
                'area': 'Eye Area',
                'suggestion': 'Improve sleep quality (7-9 hours), reduce screen time, use eye cream, consider lash grooming'
            })
            priority += 1

        # Hairstyle
        improvements.append({
            'priority': priority,
            'area': 'Hairstyle',
            'suggestion': 'Consult with stylist for hairstyle that complements your face shape and enhances your features'
        })
        priority += 1

        # General health
        improvements.append({
            'priority': priority,
            'area': 'Overall Health',
            'suggestion': 'Maintain healthy lifestyle: adequate sleep, hydration, balanced nutrition, regular exercise'
        })

        return improvements

    def __del__(self):
        """Cleanup MediaPipe resources."""
        if hasattr(self, 'face_mesh'):
            self.face_mesh.close()
