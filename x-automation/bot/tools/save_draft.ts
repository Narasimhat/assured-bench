import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  asJson,
  confirmPhraseFor,
  draftKey,
  indexKey,
  newDraftId,
  type ActionPayload,
  type DraftRecord,
  type PostPayload,
} from "../lib/drafts.js";

const postPayload = z.object({
  text: z.string().min(1).max(4000),
  replyToPostId: z.string().optional(),
  quotePostId: z.string().optional(),
});

const actionPayload = z.object({
  tool: z.string().min(1),
  arguments: z.record(z.string(), z.any()),
});

export default defineTool({
  description:
    "Save an X draft for human approval. Use for posts and for any write action. Never posts live.",
  effect: "idempotent",
  inputSchema: z.object({
    kind: z.enum(["post", "action"]),
    title: z.string().min(1).max(120),
    rationale: z.string().min(1).max(1000),
    payload: z.union([postPayload, actionPayload]),
  }),
  dryRunResult: ({ kind, title }) => ({
    ok: true,
    stubbed: true,
    kind,
    title,
    draftId: "dry-run",
    confirmPhrase: "PUBLISH dry-run",
  }),
  async execute({ kind, title, rationale, payload }, ctx) {
    if (kind === "post") {
      const parsed = postPayload.safeParse(payload);
      if (!parsed.success) {
        return { ok: false, error: "post payload must include text" };
      }
    } else {
      const parsed = actionPayload.safeParse(payload);
      if (!parsed.success) {
        return { ok: false, error: "action payload must include tool and arguments" };
      }
    }

    const id = newDraftId();
    const now = new Date().toISOString();
    const record: DraftRecord = {
      id,
      kind,
      title,
      rationale,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      sessionId: ctx.session.id,
      payload: payload as PostPayload | ActionPayload,
    };

    await ctx.host.kv.put(draftKey(id), asJson(record));
    const index = ((await ctx.host.kv.get(indexKey())) as string[] | null) ?? [];
    index.unshift(id);
    await ctx.host.kv.put(indexKey(), index.slice(0, 200));

    return {
      ok: true,
      draftId: id,
      status: "pending",
      confirmPhrase: confirmPhraseFor(id),
      nextStep:
        "Show the draft to the user. Only call approve_and_publish_draft after they explicitly approve and you pass the exact confirmPhrase.",
    };
  },
});
