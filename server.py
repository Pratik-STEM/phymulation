#!/usr/bin/env python3
"""
Phymulation Local Studio Server
- Serves static ES modules (with no-store caching)
- Converts uploaded video clips (.webm/.mp4) to H.264 .mp4 via ffmpeg
- Saves clips & snapshots in TWO places:
    1. Directly to ~/Desktop
    2. Inside ./saved_media/ for the website's Saved Clips & Snapshots vault
- Supports HTTP 206 Range requests for smooth in-browser <video> playback/scrubbing
"""

import json
import mimetypes
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DESKTOP_DIR = os.path.expanduser("~/Desktop")
VAULT_DIR = os.path.join(APP_DIR, "saved_media")
ALLOWED_EXTS = {".webm", ".mp4", ".png"}
MAX_UPLOAD_BYTES = 250 * 1024 * 1024  # 250 MB


def find_ffmpeg():
    for candidate in (
        shutil.which("ffmpeg"),
        "/opt/homebrew/bin/ffmpeg",
        "/usr/local/bin/ffmpeg",
        "/usr/bin/ffmpeg",
    ):
        if candidate and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return None


FFMPEG_BIN = find_ffmpeg()


def sanitize_filename(raw_name: str, force_mp4_for_video: bool = False) -> str:
    base = os.path.basename(raw_name or "phymulation-clip.mp4")
    stem, ext = os.path.splitext(base)
    ext = ext.lower()
    if ext not in ALLOWED_EXTS:
        ext = ".mp4"
    if force_mp4_for_video and ext != ".png":
        ext = ".mp4"
    safe_stem = re.sub(r"[^a-zA-Z0-9._-]+", "-", stem).strip("-.") or "phymulation-clip"
    return f"{safe_stem}{ext}"


def unique_pair_name(filename: str) -> str:
    """Choose a filename that does not collide in either Desktop or Vault."""
    os.makedirs(DESKTOP_DIR, exist_ok=True)
    os.makedirs(VAULT_DIR, exist_ok=True)
    stem, ext = os.path.splitext(filename)
    candidate = filename
    counter = 1
    while os.path.exists(os.path.join(DESKTOP_DIR, candidate)) or os.path.exists(
        os.path.join(VAULT_DIR, candidate)
    ):
        candidate = f"{stem}-{counter}{ext}"
        counter += 1
    return candidate


def transcode_to_mp4(raw_bytes: bytes, input_ext: str) -> bytes:
    """Transcode WebM or browser-fragmented MP4 into a standard faststart H.264 MP4."""
    if not FFMPEG_BIN:
        return raw_bytes

    in_fd, in_path = tempfile.mkstemp(suffix=input_ext or ".webm")
    out_fd, out_path = tempfile.mkstemp(suffix=".mp4")
    os.close(in_fd)
    os.close(out_fd)

    try:
        with open(in_path, "wb") as f:
            f.write(raw_bytes)

        cmd = [
            FFMPEG_BIN,
            "-y",
            "-i",
            in_path,
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-an",
            out_path,
        ]
        proc = subprocess.run(cmd, capture_output=True, timeout=120)
        if proc.returncode == 0 and os.path.getsize(out_path) > 0:
            with open(out_path, "rb") as f:
                return f.read()
    except Exception:
        pass
    finally:
        for p in (in_path, out_path):
            if os.path.exists(p):
                try:
                    os.unlink(p)
                except OSError:
                    pass

    return raw_bytes


def list_vault_items():
    os.makedirs(VAULT_DIR, exist_ok=True)
    items = []
    for fn in os.listdir(VAULT_DIR):
        ext = os.path.splitext(fn)[1].lower()
        if ext not in {".mp4", ".webm", ".png"}:
            continue
        full = os.path.join(VAULT_DIR, fn)
        if not os.path.isfile(full):
            continue
        st = os.stat(full)
        items.append({
            "filename": fn,
            "kind": "image" if ext == ".png" else "video",
            "ext": ext.lstrip("."),
            "sizeBytes": st.st_size,
            "createdAt": st.st_mtime,
            "url": f"/saved_media/{fn}",
            "desktopPath": os.path.join(DESKTOP_DIR, fn),
            "onDesktop": os.path.exists(os.path.join(DESKTOP_DIR, fn)),
        })
    items.sort(key=lambda x: x["createdAt"], reverse=True)
    return items


class DualStackHTTPServer(ThreadingHTTPServer):
    address_family = socket.AF_INET6

    def server_bind(self):
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except OSError:
            pass
        super().server_bind()


class StudioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Clip-Filename")
        super().end_headers()

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _serve_range_file(self, full_path: str):
        size = os.path.getsize(full_path)
        ctype = mimetypes.guess_type(full_path)[0] or "application/octet-stream"
        range_hdr = self.headers.get("Range")

        if range_hdr and range_hdr.startswith("bytes="):
            spec = range_hdr.replace("bytes=", "").strip().split(",")[0]
            start_s, _, end_s = spec.partition("-")
            start = int(start_s) if start_s else 0
            end = int(end_s) if end_s else size - 1
            start = max(0, min(start, size - 1))
            end = max(start, min(end, size - 1))
            chunk_len = end - start + 1

            self.send_response(206)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(chunk_len))
            self.end_headers()
            with open(full_path, "rb") as f:
                f.seek(start)
                self.wfile.write(f.read(chunk_len))
            return

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(size))
        self.end_headers()
        with open(full_path, "rb") as f:
            shutil.copyfileobj(f, self.wfile)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "desktopSave": os.access(DESKTOP_DIR, os.W_OK),
                "desktopDir": DESKTOP_DIR,
                "vaultDir": VAULT_DIR,
                "mp4Transcode": bool(FFMPEG_BIN),
                "library": True,
            })
            return

        if parsed.path == "/api/clips":
            self._send_json(200, {"ok": True, "items": list_vault_items()})
            return

        if parsed.path.startswith("/saved_media/"):
            rel_name = os.path.basename(unquote(parsed.path[len("/saved_media/"):]))
            full_path = os.path.join(VAULT_DIR, rel_name)
            if os.path.isfile(full_path):
                self._serve_range_file(full_path)
                return
            self._send_json(404, {"ok": False, "error": "Clip not found"})
            return

        super().do_GET()

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/clips":
            self._send_json(404, {"ok": False, "error": "Unknown endpoint"})
            return
        qs = parse_qs(parsed.query)
        raw_name = (qs.get("name") or [""])[0]
        safe_name = os.path.basename(raw_name)
        if not safe_name:
            self._send_json(400, {"ok": False, "error": "Missing clip name"})
            return

        target_vault = os.path.join(VAULT_DIR, safe_name)
        if os.path.isfile(target_vault):
            os.unlink(target_vault)
        self._send_json(200, {"ok": True, "items": list_vault_items()})

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/save-clip":
            self._send_json(404, {"ok": False, "error": "Unknown endpoint"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"ok": False, "error": "Invalid Content-Length"})
            return

        if length <= 0 or length > MAX_UPLOAD_BYTES:
            self._send_json(400, {"ok": False, "error": "Invalid or oversized clip payload"})
            return

        raw_data = self.rfile.read(length)
        raw_name = self.headers.get("X-Clip-Filename", "phymulation-clip.webm")
        in_ext = os.path.splitext(os.path.basename(raw_name))[1].lower()
        is_video = in_ext != ".png"

        final_bytes = raw_data
        force_mp4 = False
        if is_video and FFMPEG_BIN:
            converted = transcode_to_mp4(raw_data, in_ext)
            if converted is not raw_data:
                final_bytes = converted
                force_mp4 = True

        safe_name = sanitize_filename(raw_name, force_mp4_for_video=force_mp4)
        unique_name = unique_pair_name(safe_name)

        desktop_path = os.path.join(DESKTOP_DIR, unique_name)
        vault_path = os.path.join(VAULT_DIR, unique_name)

        try:
            with open(desktop_path, "wb") as f:
                f.write(final_bytes)
            with open(vault_path, "wb") as f:
                f.write(final_bytes)
        except OSError as exc:
            self._send_json(500, {"ok": False, "error": f"Failed saving media: {exc}"})
            return

        self._send_json(200, {
            "ok": True,
            "filename": unique_name,
            "kind": "image" if unique_name.endswith(".png") else "video",
            "ext": os.path.splitext(unique_name)[1].lstrip("."),
            "sizeBytes": len(final_bytes),
            "path": desktop_path,
            "vaultUrl": f"/saved_media/{unique_name}",
            "mp4Transcoded": force_mp4,
        })


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    os.makedirs(VAULT_DIR, exist_ok=True)
    try:
        server = DualStackHTTPServer(("::", port), StudioHandler)
    except OSError:
        server = ThreadingHTTPServer(("127.0.0.1", port), StudioHandler)

    print(f"Phymulation Studio running at http://localhost:{port}")
    print(f"Clips & snapshots save to BOTH:")
    print(f"  1. Desktop: {DESKTOP_DIR}")
    print(f"  2. Website Vault: {VAULT_DIR}")
    print(f"FFmpeg MP4 converter: {FFMPEG_BIN or 'not found (raw format)'}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()


if __name__ == "__main__":
    main()
