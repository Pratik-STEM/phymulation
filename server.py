#!/usr/bin/env python3
"""
Phymulation Local Studio Server (Hardened)
- Binds strictly to localhost (127.0.0.1) so LAN/Wi-Fi devices cannot access it
- Blocks dotfiles (.git, .env, etc.), server source files, and directory listings
- Enforces same-origin CSRF checks on state-changing POST/DELETE endpoints
- Validates uploaded media magic bytes before invoking ffmpeg or writing to disk
- Guards against path traversal and symlink escapes with realpath containment
- Supports safe HTTP 206 Range requests for smooth in-browser <video> playback
- Saves clips & snapshots atomically to ~/Desktop and ./saved_media/
"""

import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, unquote, urlparse

APP_DIR = os.path.realpath(os.path.dirname(os.path.abspath(__file__)))
DESKTOP_DIR = os.path.realpath(os.path.expanduser("~/Desktop"))
VAULT_DIR = os.path.realpath(os.path.join(APP_DIR, "saved_media"))
ALLOWED_EXTS = {".webm", ".mp4", ".png"}
MAX_UPLOAD_BYTES = 250 * 1024 * 1024  # 250 MB
BLOCKED_TOP_LEVEL = {
    "server.py",
    "start.sh",
    "package.json",
    "package-lock.json",
    "readme.md",
    "saved_media",
}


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


def is_contained_in(path: str, base_dir: str) -> bool:
    real_base = os.path.realpath(base_dir)
    real_target = os.path.realpath(path)
    return os.path.commonpath([real_base, real_target]) == real_base


def sanitize_filename(raw_name: str, force_mp4_for_video: bool = False) -> str:
    cleaned_raw = (raw_name or "phymulation-clip.mp4").replace("\x00", "").strip()
    base = os.path.basename(cleaned_raw)
    stem, ext = os.path.splitext(base)
    ext = ext.lower()
    if ext not in ALLOWED_EXTS:
        ext = ".mp4"
    if force_mp4_for_video and ext != ".png":
        ext = ".mp4"
    safe_stem = re.sub(r"[^a-zA-Z0-9._-]+", "-", stem).strip("-.")[:120] or "phymulation-clip"
    return f"{safe_stem}{ext}"


def looks_like_valid_media(data: bytes, ext: str) -> bool:
    if not data or len(data) < 12:
        return False
    if ext == ".png":
        return data[:8] == b"\x89PNG\r\n\x1a\n"
    if ext == ".webm":
        # EBML header used by WebM / Matroska containers
        return data[:4] == b"\x1a\x45\xdf\xa3"
    if ext == ".mp4":
        # ISO BMFF box header ('ftyp' at offset 4)
        return data[4:8] == b"ftyp"
    return False


def atomic_write_bytes(target_path: str, base_dir: str, data: bytes):
    os.makedirs(base_dir, exist_ok=True)
    if not is_contained_in(target_path, base_dir):
        raise OSError("Target path outside allowed directory")
    if os.path.islink(target_path):
        raise OSError("Refusing to overwrite symlink")

    fd, tmp_path = tempfile.mkstemp(dir=base_dir, prefix=".phym-tmp-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(tmp_path, 0o644)
        os.replace(tmp_path, target_path)
    except Exception:
        if os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
        raise


def unique_pair_name(filename: str) -> str:
    """Choose a filename that does not collide in either Desktop or Vault."""
    os.makedirs(DESKTOP_DIR, exist_ok=True)
    os.makedirs(VAULT_DIR, exist_ok=True)
    stem, ext = os.path.splitext(filename)
    candidate = filename
    for counter in range(1, 10001):
        if not os.path.exists(os.path.join(DESKTOP_DIR, candidate)) and not os.path.exists(
            os.path.join(VAULT_DIR, candidate)
        ):
            return candidate
        candidate = f"{stem}-{counter}{ext}"
    raise OSError("Could not allocate a unique filename")


def transcode_to_mp4(raw_bytes: bytes, input_ext: str) -> bytes:
    """Transcode WebM or browser-fragmented MP4 into a standard faststart H.264 MP4."""
    if not FFMPEG_BIN:
        return raw_bytes

    safe_ext = input_ext if input_ext in {".webm", ".mp4"} else ".webm"
    in_fd, in_path = tempfile.mkstemp(suffix=safe_ext)
    out_fd, out_path = tempfile.mkstemp(suffix=".mp4")
    os.close(in_fd)
    os.close(out_fd)

    try:
        with open(in_path, "wb") as f:
            f.write(raw_bytes)

        cmd = [
            FFMPEG_BIN,
            "-nostdin",
            "-y",
            "-protocol_whitelist",
            "file,pipe",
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
            "-f",
            "mp4",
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
        if ext not in ALLOWED_EXTS:
            continue
        full = os.path.join(VAULT_DIR, fn)
        if os.path.islink(full) or not os.path.isfile(full) or not is_contained_in(full, VAULT_DIR):
            continue
        st = os.stat(full)
        desk_full = os.path.join(DESKTOP_DIR, fn)
        items.append({
            "filename": fn,
            "kind": "image" if ext == ".png" else "video",
            "ext": ext.lstrip("."),
            "sizeBytes": st.st_size,
            "createdAt": st.st_mtime,
            "url": f"/saved_media/{quote(fn)}",
            "onDesktop": os.path.isfile(desk_full) and not os.path.islink(desk_full),
        })
    items.sort(key=lambda x: x["createdAt"], reverse=True)
    return items


class StudioHandler(SimpleHTTPRequestHandler):
    server_version = "Phymulation"
    sys_version = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        super().end_headers()

    def _is_same_origin(self) -> bool:
        origin = self.headers.get("Origin")
        if not origin:
            return True  # Non-browser or same-origin navigation without Origin header
        parsed_origin = urlparse(origin)
        if parsed_origin.scheme not in ("http", "https"):
            return False
        host_hdr = (self.headers.get("Host") or "").strip().lower()
        origin_host = (parsed_origin.netloc or "").strip().lower()
        if not origin_host:
            return False
        if origin_host == host_hdr:
            return True
        # Allow localhost <-> 127.0.0.1 equivalence on the exact same port
        origin_name = (parsed_origin.hostname or "").lower()
        host_name = (urlparse(f"http://{host_hdr}").hostname or "").lower()
        origin_port = parsed_origin.port
        host_port = urlparse(f"http://{host_hdr}").port
        return (
            origin_name in ("localhost", "127.0.0.1")
            and host_name in ("localhost", "127.0.0.1")
            and origin_port == host_port
        )

    def _is_blocked_static_path(self, url_path: str) -> bool:
        if "\x00" in url_path:
            return True
        decoded = unquote(url_path)
        if "\x00" in decoded or "\\" in decoded:
            return True
        parts = [p for p in decoded.split("/") if p and p != "."]
        if any(p == ".." or p.startswith(".") for p in parts):
            return True
        if parts and parts[0].lower() in BLOCKED_TOP_LEVEL:
            return True
        return False

    def list_directory(self, path):
        self._send_json(403, {"ok": False, "error": "Directory listing disabled"})
        return None

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _serve_range_file(self, full_path: str):
        size = os.path.getsize(full_path)
        if size <= 0:
            self._send_json(404, {"ok": False, "error": "Empty media file"})
            return

        ctype = mimetypes.guess_type(full_path)[0] or "application/octet-stream"
        range_hdr = self.headers.get("Range")

        if range_hdr and range_hdr.startswith("bytes="):
            try:
                spec = range_hdr[len("bytes="):].strip().split(",")[0].strip()
                start_s, sep, end_s = spec.partition("-")
                if not sep:
                    raise ValueError("Invalid range syntax")
                if start_s == "" and end_s != "":
                    suffix_len = int(end_s)
                    if suffix_len <= 0:
                        raise ValueError("Invalid suffix length")
                    start = max(0, size - suffix_len)
                    end = size - 1
                else:
                    start = int(start_s) if start_s else 0
                    end = int(end_s) if end_s else size - 1
                if start < 0 or start >= size or end < start:
                    raise ValueError("Out of bounds")
                end = min(end, size - 1)
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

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
        if not self._is_same_origin():
            self._send_json(403, {"ok": False, "error": "Forbidden origin"})
            return
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if "\x00" in parsed.path:
            self._send_json(400, {"ok": False, "error": "Invalid path"})
            return

        if parsed.path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "desktopSave": os.access(DESKTOP_DIR, os.W_OK),
                "mp4Transcode": bool(FFMPEG_BIN),
                "library": True,
            })
            return

        if parsed.path == "/api/clips":
            self._send_json(200, {"ok": True, "items": list_vault_items()})
            return

        if parsed.path.startswith("/saved_media/"):
            raw_rel = unquote(parsed.path[len("/saved_media/"):])
            if "\x00" in raw_rel or "/" in raw_rel or "\\" in raw_rel:
                self._send_json(400, {"ok": False, "error": "Invalid clip name"})
                return
            rel_name = os.path.basename(raw_rel)
            ext = os.path.splitext(rel_name)[1].lower()
            full_path = os.path.join(VAULT_DIR, rel_name)
            if (
                ext in ALLOWED_EXTS
                and os.path.isfile(full_path)
                and not os.path.islink(full_path)
                and is_contained_in(full_path, VAULT_DIR)
            ):
                self._serve_range_file(full_path)
                return
            self._send_json(404, {"ok": False, "error": "Clip not found"})
            return

        if self._is_blocked_static_path(parsed.path):
            self._send_json(403, {"ok": False, "error": "Access denied"})
            return

        super().do_GET()

    def do_DELETE(self):
        if not self._is_same_origin():
            self._send_json(403, {"ok": False, "error": "Forbidden cross-origin request"})
            return

        parsed = urlparse(self.path)
        if parsed.path != "/api/clips":
            self._send_json(404, {"ok": False, "error": "Unknown endpoint"})
            return
        qs = parse_qs(parsed.query)
        raw_name = (qs.get("name") or [""])[0]
        if "\x00" in raw_name or "/" in raw_name or "\\" in raw_name:
            self._send_json(400, {"ok": False, "error": "Invalid clip name"})
            return
        safe_name = os.path.basename(raw_name)
        ext = os.path.splitext(safe_name)[1].lower()
        if not safe_name or ext not in ALLOWED_EXTS:
            self._send_json(400, {"ok": False, "error": "Invalid or missing clip name"})
            return

        target_vault = os.path.join(VAULT_DIR, safe_name)
        if (
            os.path.isfile(target_vault)
            and not os.path.islink(target_vault)
            and is_contained_in(target_vault, VAULT_DIR)
        ):
            os.unlink(target_vault)
        self._send_json(200, {"ok": True, "items": list_vault_items()})

    def do_POST(self):
        if not self._is_same_origin():
            self._send_json(403, {"ok": False, "error": "Forbidden cross-origin request"})
            return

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

        raw_name = self.headers.get("X-Clip-Filename", "phymulation-clip.webm")
        if "\r" in raw_name or "\n" in raw_name or "\x00" in raw_name:
            self._send_json(400, {"ok": False, "error": "Invalid filename header"})
            return

        in_ext = os.path.splitext(os.path.basename(raw_name))[1].lower()
        if in_ext not in ALLOWED_EXTS:
            self._send_json(400, {"ok": False, "error": "Unsupported file type"})
            return

        raw_data = self.rfile.read(length)
        if len(raw_data) != length:
            self._send_json(400, {"ok": False, "error": "Incomplete upload payload"})
            return

        if not looks_like_valid_media(raw_data, in_ext):
            self._send_json(400, {"ok": False, "error": "Invalid or corrupted media signature"})
            return

        is_video = in_ext != ".png"
        final_bytes = raw_data
        force_mp4 = False
        if is_video and FFMPEG_BIN:
            converted = transcode_to_mp4(raw_data, in_ext)
            if converted is not raw_data and looks_like_valid_media(converted, ".mp4"):
                final_bytes = converted
                force_mp4 = True

        safe_name = sanitize_filename(raw_name, force_mp4_for_video=force_mp4)
        try:
            unique_name = unique_pair_name(safe_name)
            desktop_path = os.path.join(DESKTOP_DIR, unique_name)
            vault_path = os.path.join(VAULT_DIR, unique_name)
            atomic_write_bytes(desktop_path, DESKTOP_DIR, final_bytes)
            atomic_write_bytes(vault_path, VAULT_DIR, final_bytes)
        except OSError:
            self._send_json(500, {"ok": False, "error": "Failed saving media file"})
            return

        self._send_json(200, {
            "ok": True,
            "filename": unique_name,
            "kind": "image" if unique_name.endswith(".png") else "video",
            "ext": os.path.splitext(unique_name)[1].lstrip("."),
            "sizeBytes": len(final_bytes),
            "vaultUrl": f"/saved_media/{quote(unique_name)}",
            "mp4Transcoded": force_mp4,
        })


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    if not (1024 <= port <= 65535):
        raise SystemExit("Port must be between 1024 and 65535")
    os.makedirs(VAULT_DIR, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", port), StudioHandler)

    print(f"Phymulation Studio running securely at http://127.0.0.1:{port} (localhost only)")
    print("Clips & snapshots save to BOTH:")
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
