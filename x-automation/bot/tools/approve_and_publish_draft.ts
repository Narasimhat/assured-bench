import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  asJson,
  confirmPhraseFor,
  draftKey,
  type ActionPayload,
  type DraftRecord,
  type JsonValue,
  type PostPayload,
} from "../lib/drafts.js";

const ALLOWED_ACTION_TOOLS = new Set([
  "create_posts",
  "create_lists",
  "update_lists",
  "add_lists_member",
  "remove_lists_member_by_user_id",
  "create_users_bookmark",
  "delete_users_bookmark",
  "create_users_bookmark_folder",
  "create_scheduled_broadcast",
  "update_scheduled_broadcast",
  "delete_scheduled_broadcast",
  "schedule_call",
  "update_scheduled_call",
  "cancel_scheduled_call",
]);

export default defineTool({
  description:
    "Publish a pending draft to X only after the user explicitly approved it. confirmPhrase must be exactly PUBLISH <draftId>.",
  effect: "write",
  inputSchema: z.object({
    draftId: z.string().min(1),
    confirmPhrase: z.string().min(1),
  }),
  dryRunResult: ({ draftId }) => ({
    ok: true,
    stubbed: true,
    draftId,
    status: "published",
  }),
  async execute({ draftId, confirmPhrase }, ctx) {
    const expected = confirmPhraseFor(draftId);
    if (confirmPhrase !== expected) {
      return {
        ok: false,
        error: `confirmPhrase mismatch; expected "${expected}" after explicit user approval`,
      };
    }

    const item = (await ctx.host.kv.get(draftKey(draftId))) as DraftRecord | null;
    if (!item) return { ok: false, error: "draft not found" };
    if (item.status === "published") {
      return {
        ok: true,
        draftId,
        status: "published",
        already: true,
        result: (item.result ?? null) as JsonValue,
      };
    }
    if (item.status !== "pending") {
      return { ok: false, error: `draft status is ${item.status}` };
    }

    let mcpTool: string;
    let mcpArgs: Record<string, unknown>;

    if (item.kind === "post") {
      const payload = item.payload as PostPayload;
      mcpTool = "create_posts";
      mcpArgs = { text: payload.text };
      if (payload.replyToPostId) {
        mcpArgs.reply = { in_reply_to_tweet_id: payload.replyToPostId };
      }
      if (payload.quotePostId) {
        mcpArgs.quote_tweet_id = payload.quotePostId;
      }
    } else {
      const payload = item.payload as ActionPayload;
      if (!ALLOWED_ACTION_TOOLS.has(payload.tool)) {
        return { ok: false, error: `tool not allowlisted: ${payload.tool}` };
      }
      mcpTool = payload.tool;
      mcpArgs = payload.arguments as Record<string, unknown>;
    }

    const result = await ctx.host.mcp.callTool("x-write", mcpTool, mcpArgs);
    if (result.isError === true) {
      const detail = (result.structuredContent ?? result.content ?? null) as JsonValue;
      return {
        ok: false,
        error: "X write failed",
        detail,
      };
    }

    const publishedResult = (result.structuredContent ??
      result.content ??
      { ok: true }) as JsonValue;
    const updated: DraftRecord = {
      ...item,
      status: "published",
      updatedAt: new Date().toISOString(),
      result: publishedResult,
    };
    await ctx.host.kv.put(draftKey(draftId), asJson(updated));

    return {
      ok: true,
      draftId,
      status: "published",
      tool: mcpTool,
      result: publishedResult,
    };
  },
});
