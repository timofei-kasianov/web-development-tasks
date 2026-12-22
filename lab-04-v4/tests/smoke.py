"""Integration checks against real PHP; uses a temporary copy, never changes original data."""
from pathlib import Path
import html
import http.cookiejar
import re
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
php = shutil.which("php")
if not php:
    raise SystemExit("PHP CLI not found. Install PHP 8.0+ and repeat.")

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

with tempfile.TemporaryDirectory(prefix="lab04-test-") as tmp:
    project = Path(tmp) / "lab"
    shutil.copytree(ROOT, project, ignore=shutil.ignore_patterns("tests", ".git"))
    for file in project.rglob("*.php"):
        subprocess.run([php, "-l", str(file)], check=True)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = f"http://127.0.0.1:{port}/"
    with open(Path(tmp) / "server.log", "w+") as log:
        server = subprocess.Popen([php, "-S", f"127.0.0.1:{port}", "-t",
                                   str(project / "public")], stdout=log, stderr=log)
        opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()), NoRedirect())
        def request(path="index.php", data=None):
            encoded = None if data is None else urllib.parse.urlencode(data).encode()
            req = urllib.request.Request(base + path, data=encoded)
            try:
                response = opener.open(req, timeout=3)
            except urllib.error.HTTPError as exc:
                response = exc
            with response:
                return response.code, response.headers, response.read().decode("utf-8")
        try:
            for attempt in range(40):
                try:
                    status, _, body = request()
                    break
                except (OSError, urllib.error.URLError):
                    time.sleep(.1)
            else:
                raise RuntimeError("PHP server did not start")
            assert status == 200 and "Вітаємо у мінібібліотеці" in body
            assert request("index.php?page=php")[0] == 200
            assert "Основи PHP" in request("index.php?page=php")[2]
            assert request("styles.css")[0] == 200
            assert request("content/home.txt")[0] == 404
            assert request("index.php?page=missing")[0] == 404
            assert request("index.php?page=../home")[0] == 404
            assert request("index.php?page[]=home")[0] == 404
            (project / "public" / "info.php").write_text("<?php phpinfo();", encoding="utf-8")
            assert "PHP Version" in request("info.php")[2]
            (project / "public" / "info.php").unlink()
            print("PASS: PHP, initial pages, stylesheet, missing/invalid page, private data")
            status, _, form = request("index.php?action=add")
            csrf = re.search(r'name="csrf" value="([0-9a-f]{64})"', form).group(1)
            assert status == 200
            post = dict(action="add", csrf=csrf, slug="testing", title="Тестова сторінка",
                        body="Рядок 1\n<script>alert(1)</script>")
            assert request(data={**post, "csrf": "wrong"})[0] == 403
            assert request(data={**post, "slug": "../outside"})[0] == 400
            assert request(data={k: v for k, v in post.items() if k != "slug"} | {"slug[]": "bad"})[0] == 400
            assert request(data={**post, "body": ""})[0] == 400
            assert request(data={**post, "title": "Назва\nдругий рядок"})[0] == 400
            assert request(data={**post, "body": "a" * 50001})[0] == 400
            status, headers, _ = request(data=post)
            assert status == 303 and headers["Location"] == "index.php?page=testing"
            path = project / "content" / "testing.txt"
            assert path.read_text(encoding="utf-8") == post["title"] + "\n" + post["body"]
            status, _, body = request(headers["Location"])
            assert status == 200 and "Сторінку додано." in body
            assert html.escape("<script>alert(1)</script>") in body and "<script>" not in body
            assert request(data={**post, "body": "replacement"})[0] == 400
            assert "Рядок 1" in path.read_text(encoding="utf-8")
            print("PASS: CSRF, input validation, creation, redirect, persistence, escaping, duplicates")
            status, _, form = request("index.php?action=edit&page=testing")
            assert status == 200 and "Рядок 1" in form
            edit = {**post, "action": "edit", "title": "Нова назва", "body": "Оновлений текст"}
            assert request(data={**edit, "slug": "missing"})[0] == 400
            assert request(data=edit)[0] == 303
            assert path.read_text(encoding="utf-8") == "Нова назва\nОновлений текст"
            assert "Оновлений текст" in request("index.php?page=testing")[2]
            assert "Нова назва" in request()[2]
            assert len(list((project / "content").glob("*.txt"))) == 3
            assert not list((project / "content").glob(".page-*"))
            print("PASS: edit, prefilled form, navigation, saved text, cleanup")
            print("All integration checks passed.")
        finally:
            server.terminate()
            server.wait(timeout=5)
