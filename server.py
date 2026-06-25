#!/usr/bin/env python3
"""
Snap Save - servidor local de descargas.

Sirve la interfaz estatica y expone /api/download, que usa yt-dlp para
descargar el video/audio real y lo envia al navegador (descargador del
dispositivo) con Content-Disposition: attachment.

Uso:
    python3 server.py
Luego abre http://localhost:5500
"""

import json
import os
import re
import shutil
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

import yt_dlp
import static_ffmpeg.run as sfrun

PORT = int(os.environ.get("PORT", "5500"))
HOST = os.environ.get("HOST", "0.0.0.0")
ROOT = os.path.dirname(os.path.abspath(__file__))

# Resuelve (y descarga la primera vez) los binarios portatiles de ffmpeg.
FFMPEG_PATH, _FFPROBE_PATH = sfrun.get_or_fetch_platform_executables_else_raise()
FFMPEG_DIR = os.path.dirname(FFMPEG_PATH)

# Altura maxima de video por cada opcion de calidad de la interfaz.
QUALITY_HEIGHT = {"4k": 2160, "1080p": 1080, "720p": 720, "480p": 480, "360p": 360}


def _safe_filename(name: str) -> str:
    name = re.sub(r'[\\/:*?"<>|\r\n]+', "_", name).strip()
    return name[:120] or "video"


def download_media(url: str, fmt: str, quality: str):
    """Descarga a un directorio temporal y devuelve (ruta_archivo, tmpdir)."""
    tmpdir = tempfile.mkdtemp(prefix="snapsave_")
    outtmpl = os.path.join(tmpdir, "%(title).100s.%(ext)s")

    opts = {
        "outtmpl": outtmpl,
        "ffmpeg_location": FFMPEG_DIR,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "restrictfilenames": False,
        # Evita el "HTTP 403 Forbidden" de YouTube usando clientes alternativos.
        "extractor_args": {
            "youtube": {"player_client": ["ios", "android", "web_safari", "tv"]}
        },
    }

    if fmt == "audio":
        opts["format"] = "bestaudio/best"
        opts["postprocessors"] = [
            {"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "192"}
        ]
    else:
        h = QUALITY_HEIGHT.get(quality, 1080)
        opts["format"] = (
            f"bestvideo[height<={h}]+bestaudio/best[height<={h}]/best"
        )
        opts["merge_output_format"] = "mp4"

    with yt_dlp.YoutubeDL(opts) as ydl:
        ydl.extract_info(url, download=True)

    # El postprocesado cambia la extension, asi que tomamos el archivo final real.
    files = [
        os.path.join(tmpdir, f)
        for f in os.listdir(tmpdir)
        if not f.endswith((".part", ".ytdl"))
    ]
    if not files:
        shutil.rmtree(tmpdir, ignore_errors=True)
        raise RuntimeError("No se genero ningun archivo descargable.")
    filepath = max(files, key=os.path.getsize)
    return filepath, tmpdir


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # silencioso
        pass

    def _send_json(self, code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            return self._send_json(200, {"status": "ok"})
        return self._serve_static(parsed.path)

    def do_POST(self):
        if urlparse(self.path).path != "/api/download":
            return self._send_json(404, {"error": "ruta no encontrada"})

        length = int(self.headers.get("Content-Length", 0))
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._send_json(400, {"error": "JSON invalido"})

        url = (data.get("url") or "").strip()
        fmt = data.get("format", "video")
        quality = data.get("quality", "1080p")
        if not url:
            return self._send_json(400, {"error": "Falta el enlace"})

        try:
            filepath, tmpdir = download_media(url, fmt, quality)
        except Exception as e:
            msg = re.sub(r"\x1b\[[0-9;]*m", "", str(e)).split("\n")[0].strip()
            return self._send_json(500, {"error": msg})

        try:
            filename = _safe_filename(os.path.basename(filepath))
            size = os.path.getsize(filepath)
            ctype = "audio/mpeg" if filepath.endswith(".mp3") else "video/mp4"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header(
                "Content-Disposition", f'attachment; filename="{filename}"'
            )
            self.send_header("Content-Length", str(size))
            self.end_headers()
            with open(filepath, "rb") as f:
                shutil.copyfileobj(f, self.wfile, length=1024 * 256)
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)

    def _serve_static(self, path):
        if path in ("", "/"):
            path = "/index.html"
        filepath = os.path.normpath(os.path.join(ROOT, path.lstrip("/")))
        if not filepath.startswith(ROOT) or not os.path.isfile(filepath):
            self.send_error(404, "No encontrado")
            return
        ctypes = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".svg": "image/svg+xml",
        }
        ext = os.path.splitext(filepath)[1]
        with open(filepath, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctypes.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        # Nunca cachear: asegura que el navegador siempre cargue la ultima version.
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.end_headers()
        self.wfile.write(body)


def main():
    print(f"ffmpeg: {FFMPEG_PATH}")
    print(f"Snap Save corriendo en  http://{HOST}:{PORT}")
    print("Ctrl+C para detener.")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()


if __name__ == "__main__":
    main()
