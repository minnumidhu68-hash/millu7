#!/usr/bin/env python3
"""
Wingo Auto-Result Bridge
Run this in Termux (or any phone/PC) to send results automatically to your Replit bot.
The Wingo API is only accessible from home/mobile IPs — this script bridges it.

Usage:
  python wingo_bridge.py WEBHOOK_URL SECRET_KEY
  Example:
  python wingo_bridge.py https://abc.replit.app/api/webhook/result abc123secret
"""

import sys
import json
import time
try:
    import urllib.request as req
    import urllib.error
except ImportError:
    print("Python 3 required"); sys.exit(1)

HISTORY_URL = "https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://bdgah.com",
    "Referer": "https://bdgah.com/",
}

def fetch_latest():
    r = req.Request(HISTORY_URL, headers=HEADERS)
    with req.urlopen(r, timeout=10) as resp:
        data = json.loads(resp.read())
    issues = (
        data.get("data", {}).get("list") or
        data.get("data", {}).get("data") or
        data.get("list") or []
    )
    if not issues:
        return None, None
    latest = issues[0]
    period = str(latest.get("issueNumber") or latest.get("period") or "")
    number = int(latest.get("number", -1))
    if 0 <= number <= 9 and period:
        return period, number
    return None, None

def send_result(webhook_url, secret, number, period):
    body = json.dumps({"secret": secret, "number": number, "period": period}).encode()
    r = req.Request(webhook_url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with req.urlopen(r, timeout=10) as resp:
        return json.loads(resp.read())

def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)

    webhook_url = sys.argv[1].rstrip("/")
    secret = sys.argv[2]

    print(f"Wingo Bridge started")
    print(f"Webhook: {webhook_url}")
    print(f"Polling: {HISTORY_URL}")
    print("Press Ctrl+C to stop\n")

    last_period = None

    while True:
        try:
            period, number = fetch_latest()
            if period and period != last_period:
                result = send_result(webhook_url, secret, number, period)
                won = result.get("won")
                outcome = "WIN" if won is True else ("LOSS" if won is False else "sent")
                print(f"[{time.strftime('%H:%M:%S')}] Issue {period} | Number {number} | {outcome}")
                last_period = period
            else:
                print(f"[{time.strftime('%H:%M:%S')}] Waiting for new round... (last: {last_period})", end="\r")
        except KeyboardInterrupt:
            print("\nStopped.")
            break
        except Exception as e:
            print(f"[{time.strftime('%H:%M:%S')}] Error: {e}")

        time.sleep(20)

if __name__ == "__main__":
    main()
