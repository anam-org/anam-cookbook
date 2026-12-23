import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { anam, AnamApiError, type Avatar } from "./anam.ts";

const MAX_BYTES = 4.5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/** Reads a photo and checks what Anam would refuse before you upload it. */
export async function readPhoto(path: string): Promise<File> {
  const type = TYPES[extname(path).toLowerCase()];
  if (!type) throw new Error("Use a JPEG, PNG or WebP photo.");
  const bytes = await readFile(path);
  if (bytes.byteLength > MAX_BYTES) throw new Error("Use a photo of 4.5MB or less.");
  return new File([bytes], basename(path), { type });
}

/** One creation request. Anam answers when the avatar is ready to use. */
export function createAvatar(photo: File, displayName: string): Promise<Avatar> {
  const form = new FormData();
  form.append("displayName", displayName);
  form.append("avatarModel", "cara-4.1-express");
  form.append("imageFile", photo);
  return anam<Avatar>("/v1/avatars", { method: "POST", body: form }, 4 * 60_000);
}

/** Finds one of your avatars by its exact name. */
export async function findAvatar(displayName: string): Promise<Avatar | undefined> {
  // search also matches parts of names, so look through every page.
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      search: displayName,
      onlyOneShot: "true",
      perPage: "100",
      page: String(page),
    });
    const { data } = await anam<{ data: Avatar[] }>(`/v1/avatars?${query}`);
    const match = data.find((avatar) => avatar.displayName === displayName);
    if (match || data.length < 100) return match;
  }
}

/** Looks for the avatar until it appears or the time runs out. */
async function waitForAvatar(displayName: string, pollMs: number, tries: number) {
  for (let i = 0; i < tries; i++) {
    const avatar = await findAvatar(displayName).catch(() => undefined);
    if (avatar) return avatar;
    await sleep(pollMs);
  }
  return undefined;
}

/** True when the avatar may exist, or may still be on its way. */
function outcomeIsUnknown(error: unknown) {
  if (!(error instanceof AnamApiError)) return true; // Timeout or dropped connection.
  if (error.code === "CREATION_IN_PROGRESS" || error.code === "worker_failed") return true;
  // An error with no code can come from a proxy that stopped waiting for Anam.
  return error.status >= 500 && error.status !== 503 && !error.code;
}

/** Seconds to wait before sending the same photo again, or null to give up. */
function retryDelay(error: AnamApiError) {
  if (error.status !== 429 && error.status !== 503) return null;
  const seconds = error.retryAfterSeconds ?? 30;
  return seconds <= 60 ? seconds : null;
}

/**
 * Creates an avatar once, even if you run it twice or lose the connection.
 * displayName is the key, so make it unique: a name plus your own record ID.
 */
export async function createAvatarOnce(
  photo: File,
  displayName: string,
  { pollMs = 10_000, polls = 24 } = {},
): Promise<Avatar> {
  const existing = await findAvatar(displayName);
  if (existing) return existing;

  for (let attempt = 1; ; attempt++) {
    try {
      return await createAvatar(photo, displayName);
    } catch (error) {
      if (outcomeIsUnknown(error)) {
        console.warn("Lost track of the request. Checking whether the avatar was created.");
        const avatar = await waitForAvatar(displayName, pollMs, polls);
        if (avatar) return avatar;
        throw error;
      }
      const seconds = error instanceof AnamApiError ? retryDelay(error) : null;
      if (seconds === null || attempt === 4) throw error;
      await sleep(seconds * 1000);
    }
  }
}

/** Waits for the preview clip. Returns null if it isn't ready in time. */
export async function waitForPreview(id: string, { pollMs = 10_000, polls = 30 } = {}) {
  for (let i = 0; i < polls; i++) {
    const { videoUrl } = await anam<Avatar>(`/v1/avatars/${id}`);
    if (videoUrl) return videoUrl;
    await sleep(pollMs);
  }
  return null;
}
