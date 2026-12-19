(() => {
  const video = document.getElementById("camera");
  const output = document.getElementById("processed");
  const placeholder = document.getElementById("placeholder");
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const message = document.getElementById("message");
  const connection = document.getElementById("connection");
  const handStatus = document.getElementById("handStatus");
  const handedness = document.getElementById("handedness");
  const coordinates = document.getElementById("coordinates");
  const fpsLabel = document.getElementById("fps");

  let stream = null;
  let running = false;
  let busy = false;
  let lastRequestAt = 0;
  let frames = 0;
  let fpsStart = performance.now();

  // A small canvas compresses frames before uploading them to Codespaces.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: false });

  function setMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#ff858c" : "";
  }

  async function startCamera() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires a secure browser context. Open the forwarded Codespaces HTTPS URL.");
      }
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 15, max: 20 }
        }
      });
      video.srcObject = stream;
      await video.play();
      running = true;
      startBtn.disabled = true;
      stopBtn.disabled = false;
      placeholder.style.display = "none";
      output.style.display = "block";
      connection.textContent = "CONNECTED";
      connection.classList.add("online");
      setMessage("Camera connected. Sending frames to Python in Codespaces…");
      requestAnimationFrame(processLoop);
    } catch (error) {
      setMessage("Camera error: " + error.message, true);
      stopCamera();
    }
  }

  function stopCamera() {
    running = false;
    busy = false;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
    video.srcObject = null;
    output.removeAttribute("src");
    output.style.display = "none";
    placeholder.style.display = "block";
    startBtn.disabled = false;
    stopBtn.disabled = true;
    connection.textContent = "OFFLINE";
    connection.classList.remove("online");
    handStatus.textContent = "WAITING";
    handStatus.classList.remove("detected");
    handedness.textContent = "—";
    coordinates.textContent = "—";
    fpsLabel.textContent = "—";
    setMessage("Camera stopped.");
  }

  async function processLoop(now) {
    if (!running) return;
    // Limit requests to around 8–12 FPS to avoid overloading cloud CPU.
    if (!busy && now - lastRequestAt > 90 && video.videoWidth > 0) {
      busy = true;
      lastRequestAt = now;
      try {
        const targetWidth = 640;
        const scale = Math.min(1, targetWidth / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL("image/jpeg", 0.72);

        const response = await fetch("/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image })
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error || `Server returned ${response.status}`);
        }
        const data = await response.json();
        output.src = "data:image/jpeg;base64," + data.frame;

        if (data.hand_detected) {
          handStatus.textContent = "HAND DETECTED";
          handStatus.classList.add("detected");
          handedness.textContent = data.handedness || "DETECTED";
          coordinates.textContent = `${data.wrist.x.toFixed(2)} / ${data.wrist.y.toFixed(2)}`;
        } else {
          handStatus.textContent = "NO HAND";
          handStatus.classList.remove("detected");
          handedness.textContent = "—";
          coordinates.textContent = "—";
        }

        frames++;
        const elapsed = (performance.now() - fpsStart) / 1000;
        if (elapsed >= 2) {
          fpsLabel.textContent = (frames / elapsed).toFixed(1);
          frames = 0;
          fpsStart = performance.now();
        }
        setMessage("Live processing active on the Codespaces Python server.");
      } catch (error) {
        setMessage("Processing error: " + error.message, true);
        if (error.message.includes("Failed to fetch")) {
          connection.textContent = "SERVER UNAVAILABLE";
          connection.classList.remove("online");
        }
      } finally {
        busy = false;
      }
    }
    if (running) requestAnimationFrame(processLoop);
  }

  startBtn.addEventListener("click", startCamera);
  stopBtn.addEventListener("click", stopCamera);
  window.addEventListener("beforeunload", stopCamera);
})();
