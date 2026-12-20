/**
 * WebGL Canvas Clip & Snapshot Recorder
 * Records 30 FPS video clips (preferring MP4 + server ffmpeg H.264 transcode)
 * and PNG snapshots directly from the 3D WebGL canvas, saving to BOTH:
 *   1. User's Desktop (~/Desktop)
 *   2. Website's Saved Clips & Snapshots Vault (./saved_media/ via /api/clips)
 */

function isLocalStudioHost() {
  const h = (window.location?.hostname || '').toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
}

function formatTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function getCandidateMimes() {
  if (typeof MediaRecorder === 'undefined') return [];
  // Prefer native MP4 first (Chrome 126+ & Safari), then WebM (transcoded to MP4 by server.py)
  const all = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const supported = all.filter(
    (c) => typeof MediaRecorder.isTypeSupported !== 'function' || MediaRecorder.isTypeSupported(c.mime)
  );
  supported.push({ mime: '', ext: 'webm' });
  return supported;
}

function createMediaRecorder(stream) {
  const candidates = getCandidateMimes();
  let lastErr = null;

  for (const c of candidates) {
    const attempts = c.mime
      ? [{ mimeType: c.mime, videoBitsPerSecond: 6_000_000 }, { mimeType: c.mime }]
      : [{}];

    for (const opts of attempts) {
      try {
        const rec = Object.keys(opts).length > 0 ? new MediaRecorder(stream, opts) : new MediaRecorder(stream);
        return { recorder: rec, fallbackExt: c.ext };
      } catch (err) {
        lastErr = err;
      }
    }
  }
  throw lastErr || new Error('MediaRecorder initialization failed in this browser.');
}

function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    throw new Error('Invalid image data URL.');
  }
  const [header, b64] = dataUrl.split(',');
  if (!b64) throw new Error('Empty image data URL.');
  const mimeMatch = header.match(/:(image\/png|image\/jpeg|image\/webp);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function sanitizeClipFilename(name) {
  return String(name || 'phymulation-clip.mp4')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^[-.]+/, '')
    .slice(0, 120) || 'phymulation-clip.mp4';
}

export class CanvasClipRecorder {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onStateChange?: (state: object) => void, onStatus?: (msg: string) => void, onSaved?: (info: object) => void, onError?: (err: Error) => void, onLibraryUpdated?: (items: object[]) => void }} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.isRecording = false;
    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.startTime = 0;
    this.timerInterval = null;
    this.autoStopTimeout = null;
    this.activeSimId = 'simulation';
    this.fallbackExt = 'mp4';

    this.libraryItems = [];
    this.sessionFallbackItems = [];
    this.vaultSupported = false;
  }

  async refreshLibrary() {
    if (isLocalStudioHost()) {
      try {
        const res = await fetch('/api/clips', { method: 'GET' });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.items)) {
            this.vaultSupported = true;
            this.libraryItems = data.items;
            this.callbacks.onLibraryUpdated?.(this.libraryItems);
            return this.libraryItems;
          }
        }
      } catch {
        // Static server or offline fallback below
      }
    }
    this.libraryItems = [...this.sessionFallbackItems];
    this.callbacks.onLibraryUpdated?.(this.libraryItems);
    return this.libraryItems;
  }

  async deleteClip(filename) {
    if (isLocalStudioHost()) {
      try {
        const res = await fetch(`/api/clips?name=${encodeURIComponent(filename)}`, { method: 'DELETE' });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.items)) {
            this.libraryItems = data.items;
            this.callbacks.onLibraryUpdated?.(this.libraryItems);
            return;
          }
        }
      } catch {
        // fallback below
      }
    }
    for (const item of this.sessionFallbackItems) {
      if (item.filename === filename && typeof item.url === 'string' && item.url.startsWith('blob:')) {
        try { URL.revokeObjectURL(item.url); } catch { /* ignore */ }
      }
    }
    this.sessionFallbackItems = this.sessionFallbackItems.filter((item) => item.filename !== filename);
    this.libraryItems = [...this.sessionFallbackItems];
    this.callbacks.onLibraryUpdated?.(this.libraryItems);
  }

  start(simId = 'simulation', maxSeconds = 0) {
    if (this.isRecording) return;
    if (!this.canvas) {
      this.callbacks.onError?.(new Error('3D WebGL canvas not found.'));
      return;
    }

    const captureFn =
      this.canvas.captureStream ||
      this.canvas.mozCaptureStream ||
      this.canvas.webkitCaptureStream;

    if (typeof captureFn !== 'function') {
      this.callbacks.onError?.(new Error('Canvas video capture is not supported in this browser. Try Chrome or Edge, or use Snapshot (P).'));
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      this.callbacks.onError?.(new Error('MediaRecorder API is not supported in this browser.'));
      return;
    }

    try {
      try {
        this.stream = captureFn.call(this.canvas, 30);
      } catch {
        this.stream = captureFn.call(this.canvas);
      }

      const { recorder, fallbackExt } = createMediaRecorder(this.stream);
      this.mediaRecorder = recorder;
      this.fallbackExt = fallbackExt;
      this.activeSimId = simId;
      this.chunks = [];

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.chunks.push(e.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        const actualMime = this.mediaRecorder?.mimeType || this.chunks[0]?.type || 'video/webm';
        const ext = actualMime.toLowerCase().includes('mp4') ? 'mp4' : this.fallbackExt || 'webm';
        const filename = sanitizeClipFilename(`phymulation-${this.activeSimId}-${formatTimestamp()}.${ext}`);
        const blob = new Blob(this.chunks, { type: actualMime });
        this._cleanupStream();

        if (blob.size === 0) {
          this.callbacks.onError?.(
            new Error('Recorded clip had 0 bytes. Keep the animation running for at least 1 second before stopping.')
          );
          return;
        }

        this.callbacks.onStatus?.('Converting to MP4 & saving to Desktop + Website Vault...');
        try {
          const result = await this._saveBlob(blob, filename);
          await this.refreshLibrary();
          this.callbacks.onSaved?.(result);
        } catch (err) {
          this.callbacks.onError?.(err);
        }
      };

      this.mediaRecorder.onerror = (ev) => {
        this._cleanupStream();
        this.callbacks.onError?.(ev?.error || new Error('MediaRecorder failed during recording.'));
      };

      this.isRecording = true;
      this.startTime = performance.now();

      try {
        this.mediaRecorder.start(250);
      } catch {
        this.mediaRecorder.start();
      }

      this.timerInterval = window.setInterval(() => {
        const elapsedSec = (performance.now() - this.startTime) / 1000;
        this.callbacks.onStateChange?.({ isRecording: true, elapsedSec });
      }, 100);

      if (maxSeconds > 0) {
        this.autoStopTimeout = window.setTimeout(() => this.stop(), maxSeconds * 1000);
      }

      this.callbacks.onStateChange?.({ isRecording: true, elapsedSec: 0 });
      this.callbacks.onStatus?.(
        maxSeconds > 0
          ? `Recording ${maxSeconds}s clip...`
          : 'Recording clip... Click Stop (or press V) to save as MP4.'
      );
    } catch (err) {
      this._cleanupStream();
      console.error('Clip recording error:', err);
      this.callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  }

  stop() {
    if (!this.isRecording || !this.mediaRecorder) return;
    if (this.autoStopTimeout) {
      clearTimeout(this.autoStopTimeout);
      this.autoStopTimeout = null;
    }
    try {
      if (this.mediaRecorder.state === 'recording') {
        if (typeof this.mediaRecorder.requestData === 'function') {
          try {
            this.mediaRecorder.requestData();
          } catch {
            // ignore
          }
        }
        this.mediaRecorder.stop();
      } else {
        this._cleanupStream();
      }
    } catch (err) {
      this._cleanupStream();
      this.callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  }

  toggle(simId, maxSeconds = 0) {
    if (this.isRecording) this.stop();
    else this.start(simId, maxSeconds);
  }

  captureSnapshot(simId = 'simulation') {
    if (!this.canvas) return;
    const filename = sanitizeClipFilename(`phymulation-${simId}-${formatTimestamp()}.png`);
    this.callbacks.onStatus?.('Capturing PNG snapshot...');

    const handleBlob = async (blob) => {
      try {
        const result = await this._saveBlob(blob, filename);
        await this.refreshLibrary();
        this.callbacks.onSaved?.(result);
      } catch (err) {
        this.callbacks.onError?.(err);
      }
    };

    try {
      if (typeof this.canvas.toBlob === 'function') {
        this.canvas.toBlob((blob) => {
          if (blob && blob.size > 0) {
            handleBlob(blob);
          } else {
            try {
              handleBlob(dataUrlToBlob(this.canvas.toDataURL('image/png')));
            } catch (e) {
              this.callbacks.onError?.(e);
            }
          }
        }, 'image/png');
      } else {
        handleBlob(dataUrlToBlob(this.canvas.toDataURL('image/png')));
      }
    } catch (err) {
      this.callbacks.onError?.(err instanceof Error ? err : new Error('Failed to capture PNG snapshot.'));
    }
  }

  _cleanupStream() {
    this.isRecording = false;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.autoStopTimeout) {
      clearTimeout(this.autoStopTimeout);
      this.autoStopTimeout = null;
    }
    if (this.stream) {
      try {
        this.stream.getTracks().forEach((t) => t.stop());
      } catch {
        // ignore
      }
      this.stream = null;
    }
    this.callbacks.onStateChange?.({ isRecording: false, elapsedSec: 0 });
  }

  async _saveBlob(blob, filename) {
    let serverResponded = false;
    if (isLocalStudioHost()) {
      try {
        const res = await fetch('/api/save-clip', {
          method: 'POST',
          headers: {
            'X-Clip-Filename': filename,
            'Content-Type': blob.type || 'application/octet-stream',
          },
          body: blob,
        });

        if (res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            // Also keep session reference if old server.py didn't have /api/clips
            if (!data.vaultUrl) {
              const objUrl = URL.createObjectURL(blob);
              this.sessionFallbackItems.unshift({
                filename: data.filename,
                kind: data.filename.endsWith('.png') ? 'image' : 'video',
                ext: data.filename.split('.').pop(),
                sizeBytes: blob.size,
                createdAt: Date.now() / 1000,
                url: objUrl,
                desktopPath: data.path,
                onDesktop: true,
                needsServerRestart: true,
              });
            }
            return {
              method: 'desktop',
              filename: data.filename,
              path: data.path,
              vaultUrl: data.vaultUrl || null,
              mp4Transcoded: Boolean(data.mp4Transcoded),
              sizeBytes: data.sizeBytes || blob.size,
            };
          }
        }

        if (res.status === 500 || res.status === 400 || res.status === 403) {
          serverResponded = true;
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Server error (${res.status}) saving clip.`);
        }
      } catch (err) {
        if (serverResponded) throw err;
      }
    }

    // Fallback: save to in-app session gallery + trigger browser download
    const url = URL.createObjectURL(blob);
    this.sessionFallbackItems.unshift({
      filename,
      kind: filename.endsWith('.png') ? 'image' : 'video',
      ext: filename.split('.').pop(),
      sizeBytes: blob.size,
      createdAt: Date.now() / 1000,
      url,
      desktopPath: filename,
      onDesktop: false,
    });
    while (this.sessionFallbackItems.length > 25) {
      const dropped = this.sessionFallbackItems.pop();
      if (dropped?.url && dropped.url.startsWith('blob:')) {
        try { URL.revokeObjectURL(dropped.url); } catch { /* ignore */ }
      }
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return { method: 'download', filename, path: filename, sizeBytes: blob.size };
  }
}
