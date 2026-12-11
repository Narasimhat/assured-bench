# x-automation

Agent SDK project for approval-gated X automation (`@ursnarsi`).
Served prompt: `bot/instructions.md`.

## Loop

```bash
npx @grok/agent-sdk validate --dir .
npx @grok/agent-sdk info --dir . --json
npx @grok/agent-sdk tool call save_draft --dir . --input '{"kind":"post","title":"t","rationale":"r","payload":{"text":"hello"}}'
npm run check
```

Cloud VMs skip `run` / `eval` without a Cursor credential. Prefer hosted playground after deploy.

## Layout

- `bot/mcp-connections/account.ts` — X read tools (`effects: "read"`).
- `bot/host-connections/x-write.ts` — privileged writes for the gate tool only.
- `bot/tools/save_draft.ts`, `list_drafts.ts`, `reject_draft.ts`, `approve_and_publish_draft.ts`.
- `bot/schedules/daily-digest.md`, `draft-review.md` — weekday UTC crons; never publish.
- `bot/skills/x-ops/` — draft/approve procedure.

## Policy

Public X writes require human approval and exact `PUBLISH <draftId>` confirm phrase.
Do not weaken that gate. Do not advertise write MCP tools to the model.

## Video posts

Hosted X MCP cannot chunk-upload MP4. Use `scripts/x-chunked-video-post.mjs` with
secret `X_ACCESS_TOKEN` — see `docs/VIDEO_UPLOAD.md`.
