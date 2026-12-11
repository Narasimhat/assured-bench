import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { asJson, draftKey, type DraftRecord } from "../lib/drafts.js";

export default defineTool({
  description: "Reject a pending X draft so it cannot be published.",
  effect: "idempotent",
  inputSchema: z.object({
    draftId: z.string().min(1),
    reason: z.string().min(1).max(500).default("rejected by user"),
  }),
  dryRunResult: ({ draftId }) => ({
    ok: true,
    stubbed: true,
    draftId,
    status: "rejected",
  }),
  async execute({ draftId, reason }, ctx) {
    const item = (await ctx.host.kv.get(draftKey(draftId))) as DraftRecord | null;
    if (!item) return { ok: false, error: "draft not found" };
    if (item.status === "published") {
      return { ok: false, error: "already published; cannot reject" };
    }
    if (item.status === "rejected") {
      return { ok: true, draftId, status: "rejected", already: true };
    }

    const updated: DraftRecord = {
      ...item,
      status: "rejected",
      updatedAt: new Date().toISOString(),
      rationale: `${item.rationale}\nReject reason: ${reason}`,
    };
    await ctx.host.kv.put(draftKey(draftId), asJson(updated));
    return { ok: true, draftId, status: "rejected" };
  },
});
