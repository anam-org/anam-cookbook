"""Send an Anam avatar to a WHIP endpoint and type messages to it."""

import asyncio
import os
import threading

from anam import (
    AnamClient,
    AnamError,
    AnamEvent,
    EgressOptions,
    EgressWhipOptions,
    PersonaConfig,
    SessionOptions,
)
from dotenv import load_dotenv

PERSONA = PersonaConfig(
    name="Robin",
    avatar_id="edf6fdcb-acab-44b8-b974-ded72665ee26",  # Mia
    avatar_model="cara-4.1-express",  # WHIP needs a Cara 4 model.
    voice_id="6bfbe25a-979d-40f3-a92b-5394170af54b",  # Cara
    llm_id="65421f1c-c7de-4bc4-ac27-d171c16ef41f",  # Qwen 3.8 27b
    system_prompt=(
        "You are Robin, an AI presenter on a live video stream. "
        "Answer in one or two short, spoken sentences, with no lists or markdown."
    ),
    max_session_length_seconds=10 * 60,
)


def read_lines(loop: asyncio.AbstractEventLoop, lines: "asyncio.Queue[str | None]") -> None:
    """Pass what you type to the event loop. None means there is no more input."""
    try:
        while True:
            text = input()
            loop.call_soon_threadsafe(lines.put_nowait, text)
    except (EOFError, RuntimeError):
        try:
            loop.call_soon_threadsafe(lines.put_nowait, None)
        except RuntimeError:
            pass  # The program has already finished.


async def main() -> None:
    load_dotenv()
    client = AnamClient(api_key=os.environ["ANAM_API_KEY"], persona_config=PERSONA)
    ready = asyncio.Event()

    @client.on(AnamEvent.SESSION_READY)
    async def on_ready() -> None:
        ready.set()

    @client.on(AnamEvent.SERVER_WARNING)
    async def on_warning(message: str) -> None:
        print(f"Warning: {message}")

    @client.on(AnamEvent.CONNECTION_CLOSED)
    async def on_closed(code: str, reason: str | None) -> None:
        print(f"Session ended: {reason or code}")

    options = SessionOptions(
        egress=EgressOptions(
            mode="whip",
            whip=EgressWhipOptions(
                url=os.environ["WHIP_URL"],
                token=os.environ.get("WHIP_TOKEN") or None,
            ),
        ),
    )

    print("Starting the session...")
    async with client.connect(session_options=options) as session:
        closed = asyncio.create_task(session.wait_until_closed())

        # The endpoint has accepted the stream once the session is ready.
        ready_task = asyncio.create_task(ready.wait())
        await asyncio.wait({ready_task, closed}, return_when=asyncio.FIRST_COMPLETED)
        if closed.done():
            return

        print("The avatar is live. Type a message and press Enter, or 'quit' to stop.")
        await session.talk("Hi, I'm Robin, an AI presenter. Ask me anything.")

        lines: asyncio.Queue[str | None] = asyncio.Queue()
        loop = asyncio.get_running_loop()
        threading.Thread(target=read_lines, args=(loop, lines), daemon=True).start()

        while True:
            next_line = asyncio.create_task(lines.get())
            await asyncio.wait({next_line, closed}, return_when=asyncio.FIRST_COMPLETED)
            if closed.done():
                next_line.cancel()
                return
            text = next_line.result()
            if text is None or text.strip().lower() == "quit":
                return
            if text.strip():
                await session.send_message(text)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except AnamError as error:
        # details can name the setting that Anam refused.
        details = f"\n{error.details}" if error.details else ""
        raise SystemExit(f"The session failed: {error}{details}")
    except KeyboardInterrupt:
        pass
