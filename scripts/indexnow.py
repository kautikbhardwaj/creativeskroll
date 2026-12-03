"""Submit explicitly changed URLs only, after live production verification."""
import argparse
import json
import re
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

HOST = "www.creativeskroll.com"
BASE = f"https://{HOST}"
ENDPOINT = "https://www.bing.com/indexnow"
MAX_URLS = 100

def make_payload(paths, key):
    if not re.fullmatch(r"[a-f0-9]{32}", key):
        raise ValueError("Invalid IndexNow ownership key")
    urls = []
    for path in paths:
        parsed = urlsplit(path)
        if not path.startswith("/") or path.startswith("//") or parsed.scheme or parsed.netloc or parsed.query or parsed.fragment or not re.fullmatch(r"/[a-zA-Z0-9/_-]*", path):
            raise ValueError("Use canonical public paths only")
        if path.startswith(("/api/", "/admin", "/update-bot")):
            raise ValueError("Private or non-indexable endpoint")
        if path != "/" and path.endswith("/"):
            raise ValueError("Use canonical paths without trailing slash")
        url = BASE + path
        if url not in urls:
            urls.append(url)
    if not 1 <= len(urls) <= MAX_URLS:
        raise ValueError("Submit 1–100 truly changed URLs")
    return {"host": HOST, "key": key, "keyLocation": f"{BASE}/{key}.txt", "urlList": urls}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("paths", nargs="+", help="New, changed or removed canonical public paths")
    p.add_argument("--submit", action="store_true", help="Send only after verifying the production key")
    args = p.parse_args()
    keys = [f for f in Path("public").glob("*.txt") if re.fullmatch(r"[a-f0-9]{32}", f.stem)]
    if len(keys) != 1: p.error("Expected exactly one ownership key file")
    payload = make_payload(args.paths, keys[0].read_text().strip())
    if keys[0].stem != payload["key"]: p.error("Ownership key filename and content mismatch")
    print("Changed URLs:", *payload["urlList"], sep="\n")
    if not args.submit:
        print("Dry run only; no notification sent.")
        return
    with urllib.request.urlopen(payload["keyLocation"], timeout=15) as r:
        if r.status != 200 or r.geturl() != payload["keyLocation"] or r.read(129).decode().strip() != payload["key"]:
            raise SystemExit("Production ownership key not verified; no submission.")
    req = urllib.request.Request(ENDPOINT, data=json.dumps(payload).encode(), headers={"Content-Type":"application/json; charset=utf-8"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            status = r.status
    except urllib.error.HTTPError as e:
        status = e.code
    print(f"IndexNow HTTP {status}")
    if status not in (200, 202):
        raise SystemExit("Submission unsuccessful; investigate before retrying.")
    print("Accepted for discovery; indexing is not guaranteed.")

if __name__ == "__main__":
    main()
