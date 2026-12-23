"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnamEvent, ConnectionClosedCode, createClient } from "@anam-ai/js-sdk";
import type { AnamClient } from "@anam-ai/js-sdk";

type Status = "idle" | "connecting" | "connected";

export function Assistant() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");
  const clientRef = useRef<AnamClient | null>(null);
  // Goes up on every start and stop, so a call that was cancelled while it was
  // still connecting knows it's no longer wanted.
  const callRef = useRef(0);

  function stop(message = "") {
    callRef.current++;
    const client = clientRef.current;
    clientRef.current = null;
    client?.stopStreaming().catch(console.error);
    setStatus("idle");
    setNotice(message);
  }

  async function start() {
    const call = ++callRef.current;
    const isCurrent = () => call === callRef.current;
    setStatus("connecting");
    setNotice("");
    setWarning("");
    try {
      const response = await fetch("/api/session-token", { method: "POST" });
      const { sessionToken, error } = await response.json();
      if (!isCurrent()) return;
      if (!response.ok) throw new Error(error);

      const client = createClient(sessionToken);
      clientRef.current = client;

      client.addListener(AnamEvent.CONNECTION_ESTABLISHED, () => {
        if (isCurrent()) setStatus("connected");
      });
      client.addListener(AnamEvent.CONNECTION_CLOSED, (reason) => {
        if (!isCurrent()) return;
        stop(
          reason === ConnectionClosedCode.MICROPHONE_PERMISSION_DENIED
            ? "Allow the microphone in your browser, then try again."
            : "The call ended.",
        );
      });

      // A session still starts when Anam can't reach the MCP server. It just has
      // no tools, and this event says why.
      client.addListener(AnamEvent.SERVER_WARNING, (message: string) => {
        if (isCurrent()) setWarning(message);
      });

      // Show the new time as soon as the persona has moved a booking.
      client.addListener(AnamEvent.TOOL_CALL_COMPLETED, (event) => {
        if (isCurrent() && event.toolSubtype === "mcp" && event.toolName === "move_booking") {
          router.refresh();
        }
      });

      await client.streamToVideoElement("assistant-video");
      // Cancelled while it was connecting: stop the session that just started.
      if (!isCurrent()) await client.stopStreaming();
    } catch (error) {
      if (isCurrent()) stop(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  // End the call when this component goes away.
  useEffect(
    () => () => {
      callRef.current++;
      clientRef.current?.stopStreaming().catch(console.error);
    },
    [],
  );

  return (
    <section className="space-y-3">
      <video
        id="assistant-video"
        autoPlay
        playsInline
        className="aspect-[3/2] w-full rounded-xl bg-stone-900 object-cover"
      />
      <button
        onClick={() => (status === "idle" ? start() : stop())}
        className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-900"
      >
        {{ idle: "Talk to Robin", connecting: "Cancel", connected: "End call" }[status]}
      </button>
      <p role="status" className="text-sm text-stone-600">
        {status === "connecting" ? "Connecting…" : notice}
      </p>
      {warning && <p className="text-sm text-amber-800">{warning}</p>}
    </section>
  );
}
