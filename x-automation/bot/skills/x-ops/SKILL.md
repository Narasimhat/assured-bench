---
name: x-ops
description: How to draft, review, and approval-gate X posts and write actions for @ursnarsi.
---

# X ops

## Draft a post

1. Research with X read tools if needed.
2. Write concise professional text.
3. Call `save_draft` with `kind: "post"`.
4. Show the user the text, rationale, `draftId`, and `confirmPhrase`.
5. Stop. Do not publish until they approve.

## Draft a non-post write

1. Confirm the user wants the side effect.
2. `save_draft` with `kind: "action"`, `payload.tool` set to an allowlisted write tool, and concrete `arguments`.
3. Show the payload and wait for approval.

## After explicit approval

1. Confirm which draft they mean (`list_drafts` if unclear).
2. Call `approve_and_publish_draft` with the exact `confirmPhrase`.
3. Report the result URL or error. Never retry a successful publish.

## Digests

- Summarize mentions and high-signal timeline items.
- Optionally save reply drafts as pending.
- Never publish from a schedule turn.
