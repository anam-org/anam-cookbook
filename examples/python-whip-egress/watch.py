"""Serve a page on localhost that watches the LiveKit room."""

import datetime
import json
import os
import uuid
from http.server import BaseHTTPRequestHandler, HTTPServer

from dotenv import load_dotenv
from livekit import api

from livekit_ingress import ROOM

PAGE = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Watch the avatar</title>
<style>
  body { margin: 2rem auto; max-width: 60rem; font-family: system-ui, sans-serif }
  video { width: 100%; border-radius: 12px; background: #1c1917 }
</style>
<button id="watch">Watch</button>
<p id="status" role="status"></p>
<div id="stage"></div>
<script src="https://cdn.jsdelivr.net/npm/livekit-client@2.26.3/dist/livekit-client.umd.min.js"></script>
<script>
  const { url, token } = __SETTINGS__;
  const status = document.getElementById("status");
  const room = new LivekitClient.Room();
  room.on("trackSubscribed", (track) => {
    document.getElementById("stage").append(track.attach());
    status.textContent = "";
  });
  room.on("trackUnsubscribed", (track) => track.detach().forEach((element) => element.remove()));
  // Browsers only play sound after a click.
  document.getElementById("watch").onclick = async (event) => {
    event.target.disabled = true;
    status.textContent = "Waiting for the avatar...";
    try {
      await room.connect(url, token);
    } catch (error) {
      status.textContent = error.message;
      event.target.disabled = false;
    }
  };
</script>
</html>
"""


def viewer_token() -> str:
    """A token that can watch this room for an hour and can't publish to it."""
    grants = api.VideoGrants(room_join=True, room=ROOM, can_publish=False, can_publish_data=False)
    return (
        api.AccessToken()  # Reads LIVEKIT_API_KEY and LIVEKIT_API_SECRET.
        .with_identity(f"viewer-{uuid.uuid4()}")
        .with_ttl(datetime.timedelta(hours=1))
        .with_grants(grants)
        .to_jwt()
    )


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        settings = json.dumps({"url": os.environ["LIVEKIT_URL"], "token": viewer_token()})
        body = PAGE.replace("__SETTINGS__", settings).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:
        pass


if __name__ == "__main__":
    load_dotenv()
    print("Open http://localhost:8000 and press Ctrl+C here when you're done.")
    try:
        HTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
