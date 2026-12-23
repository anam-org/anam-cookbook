# Send an avatar to a WHIP endpoint

A Python script that starts an Anam session and publishes the avatar's audio and video to any WHIP endpoint. LiveKit is the worked example: one script makes the endpoint, and another serves a page to watch the room.

It goes with the recipe [Send your avatar to any WHIP endpoint](https://anam.ai/cookbook/whip-egress-livekit).

## Setup

You'll need Python 3.11 or later, [uv](https://docs.astral.sh/uv/), an API key from [Anam Lab](https://lab.anam.ai) and a [LiveKit Cloud](https://cloud.livekit.io) project.

```bash
uv sync
cp .env.example .env
```

Add your Anam key and your LiveKit project's settings to `.env`, then make the endpoint:

```bash
uv run livekit_ingress.py
```

It prints `WHIP_URL` and `WHIP_TOKEN`. Copy both lines into `.env`. The token lets anyone publish to your room, so treat it like a password.

## Run it

Start the viewer, open [http://localhost:8000](http://localhost:8000) and click **Watch**:

```bash
uv run watch.py
```

In a second terminal, start the avatar, then type to it:

```bash
uv run main.py
```

When you've finished with the endpoint, delete it:

```bash
uv run livekit_ingress.py --delete
```

## Use another provider

`main.py` doesn't know about LiveKit. Set `WHIP_URL` and `WHIP_TOKEN` to another provider's values, and leave `WHIP_TOKEN` empty if the endpoint doesn't need one. The endpoint has to use `https`, have a public address, and accept H.264 video and Opus audio.
