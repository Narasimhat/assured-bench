import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { draftKey, indexKey, type DraftRecord, type JsonValue } from "../lib/drafts.js";

export default defineTool({
  description: "List saved X drafts (pending, published, or rejected).",
  effect: "read",
  inputSchema: z.object({
    status: z.enum(["pending", "published", "rejected", "all"]).default("pending"),
    limit: z.number().int().min(1).max(50).default(20),
  }),
  async execute({ status, limit }, ctx) {
    const index = ((await ctx.host.kv.get(indexKey())) as string[] | null) ?? [];
    const drafts: JsonValue[] = [];
    for (const id of index) {
      const item = (await ctx.host.kv.get(draftKey(id))) as DraftRecord | null;
      if (!item) continue;
      if (status !== "all" && item.status !== status) continue;
      drafts.push({
        id: item.id,
        kind: item.kind,
        title: item.title,
        status: item.status,
        rationale: item.rationale,
        createdAt: item.createdAt,
        payload: item.payload as JsonValue,
      });
      if (drafts.length >= limit) break;
    }
    return {
      ok: true,
      count: drafts.length,
      drafts,
    };
  },
});
