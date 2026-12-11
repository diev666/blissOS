from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
import threading
from urllib.parse import urlsplit
import webbrowser


ROOT = Path(__file__).resolve().parent.parent
PORTS = (4173, 8080, 8000, 8765, 5500, 5050, 0)


class BlissPreviewHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".wasm": "application/wasm",
        ".wad": "application/octet-stream",
        ".mp3": "audio/mpeg",
        ".flac": "audio/flac",
        ".wav": "audio/wav",
        ".mp4": "video/mp4",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path in ("", "/"):
            self.path = "/index.html"
            if parsed.query:
                self.path += "?" + parsed.query
        super().do_GET()

    def do_HEAD(self):
        parsed = urlsplit(self.path)
        if parsed.path in ("", "/"):
            self.path = "/index.html"
            if parsed.query:
                self.path += "?" + parsed.query
        super().do_HEAD()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _serve_file(self, head_only=False):
        parsed = urlsplit(self.path)
        if parsed.path in ("", "/"):
            self.path = "/index.html"
            if parsed.query:
                self.path += "?" + parsed.query
            parsed = urlsplit(self.path)
        path = self.translate_path(parsed.path)
        if not os.path.isfile(path):
            if head_only:
                return super().do_HEAD()
            return super().do_GET()

        stat = os.stat(path)
        size = stat.st_size
        range_header = self.headers.get("Range", "").strip()
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header, re.IGNORECASE)
        if range_header and range_header.lower().startswith("bytes=") and match is None:
            range_header = ""

        byte_range = None
        unsatisfiable = False
        if match is not None:
            first, last = match.groups()
            if not first and not last:
                unsatisfiable = True
            elif size <= 0:
                unsatisfiable = True
            elif not first:
                suffix_length = int(last)
                if suffix_length <= 0:
                    unsatisfiable = True
                else:
                    byte_range = (max(0, size - suffix_length), size - 1)
            else:
                start = int(first)
                end = int(last) if last else size - 1
                if start >= size or end < start:
                    unsatisfiable = True
                else:
                    byte_range = (start, min(end, size - 1))

        if unsatisfiable:
            self.send_response(416)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if byte_range is None:
            status = 200
            start = 0
            content_length = size
        else:
            status = 206
            start, end = byte_range
            content_length = end - start + 1

        self.send_response(status)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(content_length))
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        if byte_range is not None:
            self.send_header("Content-Range", f"bytes {start}-{start + content_length - 1}/{size}")
        self.end_headers()

        if head_only:
            return
        with open(path, "rb") as file_obj:
            file_obj.seek(start)
            remaining = content_length
            while remaining > 0:
                chunk = file_obj.read(min(64 * 1024, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def do_GET(self):
        self._serve_file()

    def do_HEAD(self):
        self._serve_file(head_only=True)

    def list_directory(self, path):
        self.send_error(404, "Not found")
        return None


if __name__ == "__main__":
    server = None
    for port in PORTS:
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), BlissPreviewHandler)
            break
        except OSError as error:
            if port == 0:
                raise
            print(f"Porta {port} indisponível; tentando outra.")

    url = f"http://127.0.0.1:{server.server_address[1]}/mobile-preview.html"
    print(f"BLISS local preview: {url}")
    print("Press Ctrl+C to stop the server.")

    def open_preview():
        try:
            if not webbrowser.open(url, new=2):
                print(f"Abra este endereço no navegador: {url}")
        except Exception:
            print(f"Abra este endereço no navegador: {url}")

    threading.Timer(0.5, open_preview).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
