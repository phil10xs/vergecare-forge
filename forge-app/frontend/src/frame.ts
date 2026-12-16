/**
 * Grab a still frame from a video file for SAM grounding, mirroring the
 * vergesnag sam-frame-N.jpg pairing. Null when no frame can be captured —
 * the inspection still runs, just without grounding boxes.
 */
export async function captureFrame(file: File): Promise<Blob | null> {
  if (!file.type.startsWith("video/") || typeof document === "undefined") {
    return null;
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("timeout")), 10000);
      video.addEventListener("loadedmetadata", () => {
        window.clearTimeout(timer);
        resolve();
      });
    });
    const target = Math.min(1, (video.duration || 2) / 2);
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("timeout")), 10000);
      video.addEventListener("seeked", () => {
        window.clearTimeout(timer);
        resolve();
      });
      video.currentTime = Number.isFinite(target) ? target : 0;
    });
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    if (!width || !height) return null;
    const scale = Math.min(1, 1280 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round(width * scale));
    canvas.height = Math.max(2, Math.round(height * scale));
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
  } catch {
    return null;
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
