// Runs the example against a small stand-in for the Anam API. No key needed.
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";

type Handler = (response: ServerResponse) => void;

const saved: { id: string; displayName: string; videoUrl: string | null }[] = [];
let posts: { body: string; authorization?: string }[] = [];
let answers: Handler[] = [];

const json = (status: number, body: unknown, headers = {}): Handler => (response) => {
  response.writeHead(status, { "Content-Type": "application/json", ...headers });
  response.end(JSON.stringify(body));
};
const save = (displayName: string) => {
  const avatar = { id: `avatar-${saved.length + 1}`, displayName, videoUrl: null };
  saved.push(avatar);
  return avatar;
};

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("latin1");
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url!, "http://localhost");
  if (request.method === "POST") {
    posts.push({ body: await readBody(request), authorization: request.headers.authorization });
    return answers.shift()!(response);
  }
  if (url.pathname === "/v1/avatars") {
    const search = url.searchParams.get("search")!;
    const size = Number(url.searchParams.get("perPage"));
    const start = (Number(url.searchParams.get("page")) - 1) * size;
    const matches = saved.filter((a) => a.displayName.includes(search));
    return json(200, { data: matches.slice(start, start + size) })(response);
  }
  const avatar = saved.find((a) => url.pathname.endsWith(a.id))!;
  json(200, avatar)(response);
  avatar.videoUrl = "https://example.com/preview.mp4"; // Ready on the next read.
});

let avatars: typeof import("../src/avatars.ts");
let photo: File;
const fast = { pollMs: 5, polls: 5 };

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  process.env.ANAM_API_URL = `http://localhost:${(server.address() as AddressInfo).port}`;
  process.env.ANAM_API_KEY = "test-key";
  avatars = await import("../src/avatars.ts");
  const path = join(await mkdtemp(join(tmpdir(), "avatar-")), "sam.jpg");
  await writeFile(path, "not a real photo");
  photo = await avatars.readPhoto(path);
});
after(() => server.close());
beforeEach(() => {
  saved.length = 0;
  posts = [];
  answers = [];
});

test("uploads the photo and returns the avatar", async () => {
  answers = [(response) => json(201, save("Sam 1"))(response)];
  const avatar = await avatars.createAvatarOnce(photo, "Sam 1", fast);
  assert.equal(avatar.id, "avatar-1");
  assert.equal(posts[0].authorization, "Bearer test-key");
  assert.match(posts[0].body, /name="displayName"\r\n\r\nSam 1/);
  assert.match(posts[0].body, /name="imageFile"; filename="sam.jpg"\r\nContent-Type: image\/jpeg/);
  assert.equal(await avatars.waitForPreview(avatar.id, fast), "https://example.com/preview.mp4");
});

test("doesn't create the same name twice", async () => {
  save("Sam 10");
  save("Sam 1");
  assert.equal((await avatars.createAvatarOnce(photo, "Sam 1", fast)).id, "avatar-2");
  assert.equal(posts.length, 0);
});

test("looks past the first page of similar names", async () => {
  for (let i = 100; i < 220; i++) save(`Sam ${i}`);
  save("Sam 1");
  assert.equal((await avatars.createAvatarOnce(photo, "Sam 1", fast)).displayName, "Sam 1");
  assert.equal(posts.length, 0);
});

test("never resends a refused photo", async () => {
  const error = "The image appears to be a celebrity or public figure. Please upload your own photo instead.";
  answers = [json(422, { error, code: "moderation_blocked" })];
  await assert.rejects(avatars.createAvatarOnce(photo, "Sam 1", fast), {
    status: 422,
    code: "moderation_blocked",
    message: error,
  });
  assert.equal(posts.length, 1);
});

test("says which field was wrong", async () => {
  const summary = "displayName: Name must be at least 3 characters";
  answers = [json(400, { error: "Validation error", summary })];
  await assert.rejects(avatars.createAvatarOnce(photo, "Al", fast), { status: 400, message: summary });
});

test("waits and retries when creation is busy", async () => {
  answers = [
    json(429, { error: "Busy", code: "CREATION_BUSY" }, { "Retry-After": "0" }),
    (response) => json(201, save("Sam 1"))(response),
  ];
  assert.equal((await avatars.createAvatarOnce(photo, "Sam 1", fast)).id, "avatar-1");
  assert.equal(posts.length, 2);
});

test("stops at a daily limit", async () => {
  const rateLimit = { window: "day", limit: 10, resetAt: "2027-01-01T00:00:00.000Z", retryAfterSeconds: 9000 };
  answers = [
    json(429, { error: "Limit", code: "moderation_rate_limited", rateLimit }, { "Retry-After": "9000" }),
  ];
  await assert.rejects(avatars.createAvatarOnce(photo, "Sam 1", fast), { rateLimit });
  assert.equal(posts.length, 1);
});

test("finds the avatar after a proxy gives up", async () => {
  answers = [
    (response) => {
      setTimeout(() => save("Sam 1"), 12);
      response.writeHead(524).end("<html>timeout</html>");
    },
  ];
  assert.equal((await avatars.createAvatarOnce(photo, "Sam 1", fast)).displayName, "Sam 1");
  assert.equal(posts.length, 1);
});

test("finds the avatar after a dropped connection, without posting again", async () => {
  answers = [
    (response) => {
      setTimeout(() => save("Sam 1"), 12);
      response.destroy();
    },
  ];
  assert.equal((await avatars.createAvatarOnce(photo, "Sam 1", fast)).displayName, "Sam 1");
  assert.equal(posts.length, 1);
});
