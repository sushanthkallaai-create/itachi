import base64
import binascii
import time

import cv2
import mediapipe as mp
import numpy as np
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# MediaPipe Hands API used by this Stage 1 project.
mp_hands = mp.solutions.hands
mp_draw = mp.solutions.drawing_utils
mp_styles = mp.solutions.drawing_styles

# A single Hands instance is reused for requests.
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    model_complexity=0,
    min_detection_confidence=0.6,
    min_tracking_confidence=0.6,
)

@app.get("/")
def index():
    return render_template("index.html")

@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "Itachi Stage 1"})

@app.post("/process")
def process_frame():
    payload = request.get_json(silent=True) or {}
    image_data = payload.get("image", "")

    if not isinstance(image_data, str) or not image_data:
        return jsonify({"error": "Missing image frame."}), 400

    # Accept either a data URL or raw base64.
    if "," in image_data:
        image_data = image_data.split(",", 1)[1]

    try:
        raw = base64.b64decode(image_data, validate=True)
    except (binascii.Error, ValueError):
        return jsonify({"error": "Invalid image encoding."}), 400

    if len(raw) > 2_000_000:
        return jsonify({"error": "Frame is too large. Reduce camera resolution."}), 413

    buffer = np.frombuffer(raw, dtype=np.uint8)
    frame = cv2.imdecode(buffer, cv2.IMREAD_COLOR)

    if frame is None:
        return jsonify({"error": "Could not decode camera frame."}), 400

    # Limit processing size for lower latency in Codespaces.
    height, width = frame.shape[:2]
    max_width = 640
    if width > max_width:
        scale = max_width / width
        frame = cv2.resize(frame, (max_width, int(height * scale)))

    # Browser image is mirrored for a natural selfie view.
    frame = cv2.flip(frame, 1)
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    result = hands.process(rgb)

    hand_detected = False
    wrist_position = None
    handedness = None

    if result.multi_hand_landmarks:
        hand_detected = True
        for index, hand_landmarks in enumerate(result.multi_hand_landmarks):
            mp_draw.draw_landmarks(
                frame,
                hand_landmarks,
                mp_hands.HAND_CONNECTIONS,
                mp_styles.get_default_hand_landmarks_style(),
                mp_styles.get_default_hand_connections_style(),
            )
            wrist = hand_landmarks.landmark[0]
            wrist_position = {
                "x": round(wrist.x, 3),
                "y": round(wrist.y, 3),
            }
            if result.multi_handedness:
                handedness = result.multi_handedness[index].classification[0].label

    # Encode the annotated frame as JPEG for the browser.
    ok, encoded = cv2.imencode(
        ".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 75]
    )
    if not ok:
        return jsonify({"error": "Could not encode processed frame."}), 500

    frame_b64 = base64.b64encode(encoded.tobytes()).decode("ascii")
    return jsonify({
        "frame": frame_b64,
        "hand_detected": hand_detected,
        "wrist": wrist_position,
        "handedness": handedness,
        "width": int(frame.shape[1]),
        "height": int(frame.shape[0]),
        "server_time": time.time(),
    })

@app.teardown_appcontext
def cleanup(_error=None):
    # The shared MediaPipe instance remains alive between requests.
    pass

if __name__ == "__main__":
    # Codespaces forwards this port through its Ports tab.
    app.run(host="0.0.0.0", port=5000, threaded=True, debug=False)
