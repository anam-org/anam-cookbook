import { AnamApiError } from "./anam.ts";
import { createAvatarOnce, findAvatar, readPhoto, waitForPreview } from "./avatars.ts";

const [path, displayName] = process.argv.slice(2);
if (!path || !displayName) {
  console.error('Usage: pnpm create-avatar ./photo.jpg "Sam 1042"');
  process.exit(1);
}

try {
  const photo = await readPhoto(path);
  if (await findAvatar(displayName)) {
    console.log("You already have an avatar with this name, so this photo wasn't used.");
  } else {
    console.log("Creating the avatar. This can take a few minutes.");
  }
  const avatar = await createAvatarOnce(photo, displayName);
  console.log(`Ready: ${avatar.displayName}\nAvatar ID: ${avatar.id}`);

  console.log("Waiting for the preview clip. You can use the avatar already.");
  console.log(`Preview: ${(await waitForPreview(avatar.id)) ?? "not ready yet"}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  if (error instanceof AnamApiError) {
    console.error(`Status ${error.status}${error.code ? `, code ${error.code}` : ""}`);
    if (error.rateLimit) console.error(`Try again after ${error.rateLimit.resetAt}`);
  }
  process.exitCode = 1;
}
