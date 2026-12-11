#!/usr/bin/env node
/**
 * Chunked X video upload + post.
 *
 * The Cursor-hosted X MCP only exposes simple media_upload (images/GIFs).
 * Videos need INIT → APPEND → FINALIZE on api.x.com, then create a post.
 *
 * Required env (Cloud Agent / local secrets — never pass on argv):
 *   X_ACCESS_TOKEN  OAuth 2.0 user access token with tweet.write + media.write
 * Optional:
 *   X_TEXT          Post text (default: ASSURED Bench caption)
 *   X_VIDEO_PATH    Path to mp4 (default: /opt/cursor/artifacts/assured-bench-x-short-vo.mp4)
 *   X_MADE_WITH_AI  "1" to set made_with_ai (default: 1)
 *
 * Usage:
 *   node scripts/x-chunked-video-post.mjs
 *   node scripts/x-chunked-video-post.mjs --dry-run
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const INIT_URL = "https://api.x.com/2/media/upload/initialize";
const appendUrl = (id) => `https://api.x.com/2/media/upload/${id}/append`;
const finalizeUrl = (id) => `https://api.x.com/2/media/upload/${id}/finalize`;
const STATUS_URL = "https://api.x.com/2/media/upload";
const TWEETS_URL = "https://api.x.com/2/tweets";
const CHUNK = 4 * 1024 * 1024;

const dryRun = process.argv.includes("--dry-run");
const token = process.env.X_ACCESS_TOKEN || "";
const videoPath =
  process.env.X_VIDEO_PATH ||
  "/opt/cursor/artifacts/assured-bench-x-short-vo.mp4";
const text =
  process.env.X_TEXT ||
  "ASSURED Bench makes CRISPR design → order → QC simple for genome engineering in human stem cells — no coding required. Clear designs, vendor-ready orders, and private on-device clone QC.";
const madeWithAi = (process.env.X_MADE_WITH_AI || "1") !== "0";

function authHeaders(json = true) {
  const h = { Authorization: `Bearer ${token}` };
  if (json) h["Content-Type"] = "application/json";
  return h;
}

async function readJson(res) {
  const body = await res.text();
  let data = null;
  try {
    data = body ? JSON.parse(body) : null;
  } catch {
    data = { raw: body };
  }
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}: ${body.slice(0, 500)}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

async function initUpload(totalBytes) {
  const res = await fetch(INIT_URL, {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify({
      media_type: "video/mp4",
      total_bytes: totalBytes,
      media_category: "tweet_video",
    }),
  });
  const data = await readJson(res);
  const id = data?.data?.id;
  if (!id) throw new Error(`INIT missing media id: ${JSON.stringify(data)}`);
  return String(id);
}

async function appendChunk(mediaId, segmentIndex, chunk) {
  const form = new FormData();
  form.append("segment_index", String(segmentIndex));
  form.append(
    "media",
    new Blob([chunk], { type: "application/octet-stream" }),
    "chunk.mp4"
  );
  const res = await fetch(appendUrl(mediaId), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  await readJson(res);
}

async function finalizeUpload(mediaId) {
  const res = await fetch(finalizeUrl(mediaId), {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify({}),
  });
  return readJson(res);
}

async function waitUntilProcessed(mediaId) {
  for (let i = 0; i < 60; i++) {
    const url = new URL(STATUS_URL);
    url.searchParams.set("media_id", mediaId);
    url.searchParams.set("command", "STATUS");
    const res = await fetch(url, { headers: authHeaders(false) });
    const data = await readJson(res);
    const info = data?.data?.processing_info || data?.processing_info;
    if (!info) return data;
    const state = info.state;
    if (state === "succeeded") return data;
    if (state === "failed") {
      throw new Error(`Media processing failed: ${JSON.stringify(info)}`);
    }
    const wait = Math.max(1, Number(info.check_after_secs || 2));
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  throw new Error("Timed out waiting for media processing");
}

async function createPost(mediaId) {
  const body = {
    text,
    media: { media_ids: [mediaId] },
  };
  if (madeWithAi) body.made_with_ai = true;
  const res = await fetch(TWEETS_URL, {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(body),
  });
  return readJson(res);
}

async function main() {
  const abs = path.resolve(videoPath);
  if (!fs.existsSync(abs)) {
    console.error(JSON.stringify({ ok: false, error: `Video not found: ${abs}` }));
    process.exit(2);
  }
  const totalBytes = fs.statSync(abs).size;
  if (dryRun) {
    console.log(
      JSON.stringify({
        ok: true,
        dryRun: true,
        videoPath: abs,
        totalBytes,
        text,
        madeWithAi,
        hasAccessToken: Boolean(token),
      })
    );
    return;
  }
  if (!token) {
    console.error(
      JSON.stringify({
        ok: false,
        error:
          "Missing X_ACCESS_TOKEN. Add an OAuth 2.0 user access token with tweet.write and media.write (X Developer App), then re-run.",
      })
    );
    process.exit(2);
  }

  const mediaId = await initUpload(totalBytes);
  const fd = fs.openSync(abs, "r");
  try {
    let offset = 0;
    let segment = 0;
    const buf = Buffer.alloc(CHUNK);
    while (offset < totalBytes) {
      const read = fs.readSync(fd, buf, 0, CHUNK, offset);
      await appendChunk(mediaId, segment, buf.subarray(0, read));
      offset += read;
      segment += 1;
    }
  } finally {
    fs.closeSync(fd);
  }

  await finalizeUpload(mediaId);
  await waitUntilProcessed(mediaId);
  const post = await createPost(mediaId);
  const id = post?.data?.id;
  console.log(
    JSON.stringify({
      ok: true,
      mediaId,
      postId: id || null,
      url: id ? `https://x.com/i/web/status/${id}` : null,
      text: post?.data?.text || text,
    })
  );
}

main().catch((err) => {
  console.error(
    JSON.stringify({
      ok: false,
      error: err.message,
      status: err.status || null,
      body: err.body || null,
    })
  );
  process.exit(1);
});
