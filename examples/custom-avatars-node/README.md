# Create custom avatars through the API

A small Node.js script that turns a photo into an Anam avatar, then uses it in a persona. It handles refused photos, limits and dropped connections.

It goes with the recipe [Create custom avatars through the API](https://anam.ai/cookbook/create-custom-avatars-api).

## Setup

You'll need Node.js 22.18 or later, pnpm, and an API key from [Anam Lab](https://lab.anam.ai).

```bash
pnpm install
cp .env.example .env
```

Add your key to `.env`, then:

```bash
pnpm create-avatar ./photo.jpg "Sam 1042"
pnpm create-persona <avatar-id>
```

Give every avatar a unique name. The script looks for that name first, so running it twice doesn't create two avatars.

## Files

- `src/anam.ts` sends requests to Anam and turns failed ones into errors with a code.
- `src/avatars.ts` checks the photo, creates the avatar and decides what to retry.
- `src/create-avatar.ts` and `src/create-persona.ts` are the two commands.
- `test/avatars.test.ts` runs the code against a stand-in for the API.

## Checks

These need no API key:

```bash
pnpm typecheck
pnpm test
```
