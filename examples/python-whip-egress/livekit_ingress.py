"""Create a WHIP ingress for a LiveKit room and print the settings main.py needs."""

import asyncio
import sys

from dotenv import load_dotenv
from livekit import api

NAME = "anam-avatar"
ROOM = "anam-whip-demo"


async def main() -> None:
    load_dotenv()
    # Reads LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET.
    async with api.LiveKitAPI() as livekit:
        found = await livekit.ingress.list_ingress(api.ListIngressRequest(room_name=ROOM))
        ingress = next((item for item in found.items if item.name == NAME), None)

        if "--delete" in sys.argv:
            if ingress:
                await livekit.ingress.delete_ingress(
                    api.DeleteIngressRequest(ingress_id=ingress.ingress_id)
                )
            print("Deleted." if ingress else "There was nothing to delete.")
            return

        if ingress is None:
            ingress = await livekit.ingress.create_ingress(
                api.CreateIngressRequest(
                    input_type=api.IngressInput.WHIP_INPUT,
                    name=NAME,
                    room_name=ROOM,
                    participant_identity="anam-avatar",
                    participant_name="Robin",
                    # Pass Anam's video straight through instead of encoding it again.
                    enable_transcoding=False,
                )
            )

    print(f"WHIP_URL={ingress.url}")
    print(f"WHIP_TOKEN={ingress.stream_key}")


if __name__ == "__main__":
    asyncio.run(main())
