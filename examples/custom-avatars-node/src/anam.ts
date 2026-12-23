// Server only. This file reads your Anam API key.

const API_URL = process.env.ANAM_API_URL ?? "https://api.anam.ai";

export type Avatar = {
  id: string;
  displayName: string;
  imageUrl: string;
  /** A short preview clip. Null while it's still being made. */
  videoUrl: string | null;
  availableVersions: string[];
};

type RateLimit = {
  window: string;
  limit: number;
  resetAt: string;
  retryAfterSeconds: number;
};

export class AnamApiError extends Error {
  status: number;
  code: string | undefined;
  retryAfterSeconds: number | undefined;
  rateLimit: RateLimit | undefined;

  constructor(status: number, body: Record<string, unknown>, retryAfter: string | null) {
    // Validation errors name the field in summary. Everything else uses error.
    super(String(body.summary ?? body.error ?? `Anam answered ${status}`));
    this.name = "AnamApiError";
    this.status = status;
    this.code = typeof body.code === "string" ? body.code : undefined;
    this.rateLimit = body.rateLimit as RateLimit | undefined;
    this.retryAfterSeconds = retryAfter ? Number(retryAfter) : undefined;
  }
}

/** Calls the Anam API and throws an AnamApiError for anything but a 2xx. */
export async function anam<T>(path: string, init: RequestInit = {}, timeoutMs = 30_000): Promise<T> {
  const apiKey = process.env.ANAM_API_KEY;
  if (!apiKey) throw new Error("Set ANAM_API_KEY in .env first.");

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new AnamApiError(response.status, body, response.headers.get("Retry-After"));
  }
  return body as T;
}
