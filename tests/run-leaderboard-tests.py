import functools
import http.server
import os
import pathlib
import subprocess
import sys
import tempfile
import threading


root = pathlib.Path(__file__).resolve().parent.parent
chrome = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
ui = len(sys.argv) > 1 and sys.argv[1] == "ui"


class TestHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if ui and path == "/src/game/scene.js":
            return str(root / "tests" / "scene-stub.js")
        return super().translate_path(path)


handler = functools.partial(TestHandler, directory=str(root))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
try:
    with tempfile.TemporaryDirectory(prefix="chrome-test-", dir=root / "tests") as profile:
        result = subprocess.run(
            [chrome, "--headless", "--disable-gpu", "--no-sandbox", "--disable-extensions",
             "--use-angle=swiftshader", "--enable-unsafe-swiftshader", f"--user-data-dir={profile}",
             "--virtual-time-budget=5000", "--dump-dom",
             f"http://127.0.0.1:{server.server_port}/tests/leaderboard{'-ui' if ui else ''}.html"],
            capture_output=True, text=True, timeout=40,
        )
    print(result.stdout)
    if result.returncode or "<title>PASS</title>" not in result.stdout:
        print(result.stderr, file=sys.stderr)
        sys.exit(1)
finally:
    server.shutdown()
    server.server_close()