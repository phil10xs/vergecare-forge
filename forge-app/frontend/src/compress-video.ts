/**
 * Browser video compression for check-ins. Oversized clips are re-encoded
 * to 720p at a capped bitrate while preserving the narration audio track
 * the pipeline transcribes. Quality-first fallbacks: anything that cannot
 * be compressed safely resolves the original file so the check-in proceeds.
 */

export const COMPRESS_BYTES_THRESHOLD = 20 * 1024 * 1024;
export const COMPRESS_MAX_EDGE = 1280;
export const COMPRESS_VIDEO_BITRATE = 5_000_000;
export const COMPRESS_AUDIO_BITRATE = 128_000;

export function needsCompression(file: File): boolean {
  return file.type.startsWith("video/") && file.size > COMPRESS_BYTES_THRESHOLD;
}

const MIME_PREFERENCE = [
  "video/mp4",
  'video/webm;codecs="vp9,opus"',
  'video/webm;codecs="vp8,opus"',
  "video/webm",
];

function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const mime of MIME_PREFERENCE) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Ignore and try the next candidate.
    }
  }
  return null;
}

function outputName(name: string, mime: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, "") || "clip";
  return `${base}.${mime === "video/mp4" ? "mp4" : "webm"}`;
}

function eventOnce(
  target: HTMLElement,
  name: string,
  timeoutMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      target.removeEventListener(name, done);
      reject(new Error("timeout"));
    }, timeoutMs);
    function done() {
      window.clearTimeout(timer);
      target.removeEventListener(name, done);
      resolve();
    }
    target.addEventListener(name, done);
  });
}

export async function compressVideo(file: File): Promise<File> {
  try {
    return await transcode(file);
  } catch {
    return file;
  }
}

async function transcode(file: File): Promise<File> {
  if (typeof document === "undefined") return file;
  const AudioContextImpl =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  // No audio pipeline, no compression: narration must survive.
  if (!AudioContextImpl) return file;
  const mime = pickMimeType();
  if (!mime) return file;

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.playsInline = true;
  video.src = url;
  try {
    await eventOnce(video, "loadedmetadata", 10000);
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (!width || !height || !duration) return file;
    const scale = Math.min(1, COMPRESS_MAX_EDGE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round((width * scale) / 2) * 2);
    canvas.height = Math.max(2, Math.round((height * scale) / 2) * 2);
    const context = canvas.getContext("2d");
    const canvasStream =
      typeof canvas.captureStream === "function"
        ? canvas.captureStream(30)
        : null;
    if (!context || !canvasStream) return file;

    const audioContext = new AudioContextImpl();
    try {
      const source = audioContext.createMediaElementSource(video);
      const destination = audioContext.createMediaStreamDestination();
      source.connect(destination);
      for (const track of destination.stream.getAudioTracks()) {
        canvasStream.addTrack(track);
      }
      const recorder = new MediaRecorder(canvasStream, {
        mimeType: mime,
        videoBitsPerSecond: COMPRESS_VIDEO_BITRATE,
        audioBitsPerSecond: COMPRESS_AUDIO_BITRATE,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      const stopped = new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve();
        recorder.onerror = () => reject(new Error("recorder failed"));
      });

      let drawing = true;
      const draw = () => {
        if (!drawing) return;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        requestAnimationFrame(draw);
      };
      const finished = eventOnce(video, "ended", duration * 1000 + 20000);
      await video.play();
      draw();
      recorder.start(1000);
      await finished;
      drawing = false;
      recorder.stop();
      await stopped;

      const blob = new Blob(chunks, { type: mime.split(";")[0] });
      if (!blob.size || blob.size >= file.size) return file;
      return new File([blob], outputName(file.name, mime), {
        type: blob.type,
      });
    } finally {
      await audioContext.close().catch(() => undefined);
    }
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
