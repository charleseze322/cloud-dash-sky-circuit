import functools
import http.server
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import threading


root = pathlib.Path(__file__).resolve().parent.parent
chrome = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")


class TestHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path == "/src/game/scene.js":
            return str(root / "tests" / "scene-stub.js")
        return super().translate_path(path)


handler = functools.partial(TestHandler, directory=str(root))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
try:
    with tempfile.TemporaryDirectory(prefix="chrome-game-smoke-", dir=root / "tests") as profile:
        result = subprocess.run(
            [chrome, "--headless", "--disable-gpu", "--no-sandbox", "--disable-extensions",
             "--use-angle=swiftshader", "--enable-unsafe-swiftshader", f"--user-data-dir={profile}",
             "--virtual-time-budget=7000", "--dump-dom",
             f"http://127.0.0.1:{server.server_port}/tests/game-smoke.html"],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60,
        )
    output = re.search(r'<pre id="results">(.*?)</pre>', result.stdout, re.DOTALL)
    print(output.group(1) if output else result.stdout.encode("ascii", errors="replace").decode("ascii"))
    if result.returncode or "<title>PASS</title>" not in result.stdout:
        print(result.stderr, file=sys.stderr)
        sys.exit(1)
finally:
    server.shutdown()
    server.server_close()