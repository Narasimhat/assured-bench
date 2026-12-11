# Posting video from this agent

## Why GIFs worked but MP4 failed

Cursor’s hosted **X** MCP exposes `media_upload` for **images and GIFs only**.
X requires **chunked** upload for video:

1. `POST /2/media/upload/initialize`
2. `POST /2/media/upload/{id}/append` (chunks)
3. `POST /2/media/upload/{id}/finalize`
4. Poll status, then `POST /2/tweets` with `media.media_ids`

Those chunked tools are **not** in the current X connector (chat has its own media upload flow; it cannot attach to a public Post).

## Way that works from Cloud Agents

Use the script in this repo with an X Developer App user token:

```bash
# Secret (never paste into chat): X_ACCESS_TOKEN
# Scopes: tweet.write, media.write, offline.access (recommended)
X_VIDEO_PATH=/path/to/video.mp4 \
X_TEXT='Your caption' \
node x-automation/scripts/x-chunked-video-post.mjs
```

### One-time setup

1. Create an App at [console.x.com](https://console.x.com) with **Read and write**.
2. Complete OAuth 2.0 user auth (PKCE) once and store a user **access token** (and refresh token if you have one) as a Cloud Agent secret named `X_ACCESS_TOKEN`.
3. Re-run the Cloud Agent (or inject the secret) and run the script.

Dry run (no network write):

```bash
node x-automation/scripts/x-chunked-video-post.mjs --dry-run
```

## Alternatives

| Approach | Pros | Cons |
| --- | --- | --- |
| This script + `X_ACCESS_TOKEN` | Works in Cloud Agents; real MP4 + audio | Needs your X Developer App + secret |
| Desktop Cursor + [x-api-mcp](https://github.com/fatwang2/x-api-mcp) | Chunked video built-in | Local/desktop, not this Cloud VM |
| Manual attach on x.com | Immediate | Not automated |
| Host MP4 elsewhere + link | No media API | Worse feed preview than native video |

## Security

- Never commit tokens.
- Never paste tokens into chat.
- Prefer Cloud Agent / App Secrets UI for `X_ACCESS_TOKEN`.
