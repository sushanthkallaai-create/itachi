# ITACHI – Crow Transformation (Stage 1)

Browser webcam + Python cloud processing for GitHub Codespaces.

## What Stage 1 does
- Opens your laptop webcam in the browser.
- Sends compressed JPEG frames to a Flask server in Codespaces.
- Uses MediaPipe Hands to detect one hand and its 21 landmarks.
- Uses OpenCV to draw the hand skeleton and return the annotated frame.
- Displays hand status, handedness, wrist coordinates and approximate round-trip FPS.

## Run in GitHub Codespaces

1. Create a GitHub repository and upload this project, or use **Add file → Upload files**.
2. Open the repository in a Codespace.
3. Wait for the devcontainer to finish creating. It uses Python 3.11.
4. In the Codespaces terminal, run:

   ```bash
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   python app.py
   ```

5. Open the **Ports** tab in the bottom panel.
6. Find port `5000`. Set its visibility to **Public** only if necessary for your access setup; **Private** is normally sufficient for your own signed-in browser.
7. Click **Open in Browser**. Use the HTTPS forwarded URL.
8. Click **START CAMERA** and allow camera permission in your browser.

## Important
- Do not use `cv2.VideoCapture(0)` in Codespaces: the cloud container does not have direct access to your laptop webcam.
- Camera access works from the browser's secure HTTPS forwarded URL, not from the Codespaces terminal.
- Keep the Python server running in the terminal.
- The browser sends frames to the cloud. The FPS shown is approximate end-to-end processing throughput, not the webcam's native FPS.
- Start with one hand and good lighting. Cloud CPU and network latency affect smoothness.
- Do not share your forwarded URL publicly if you do not intend others to access the app.

## Troubleshooting

### `mediapipe` cannot be installed
Confirm the Codespace uses Python 3.11:
```bash
python --version
```
Then update pip and install:
```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Camera permission error
Open the forwarded HTTPS URL in Chrome or Edge, click the lock/site-controls icon, and allow Camera. Reload the page.

### Port 5000 does not open
Keep `python app.py` running. In the Ports tab, add port 5000 if it is not listed, then open it in the browser.

### Low frame rate
The app intentionally limits uploads to reduce cloud CPU and network load. Try closing other tabs or using a lower camera resolution.

## Stage roadmap
- Stage 1: Browser webcam + cloud hand tracking.
- Stage 2: Gesture recognition.
- Stage 3: Crow animation and particles.
- Stage 4: Gesture-controlled crow effects.
- Stage 5: Cinematic compositing and sound.
