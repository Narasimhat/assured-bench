import { defineConnection } from "@grok/agent-sdk/connections";

// Privileged X writes. Not advertised to the model — only callable via
// ctx.host.mcp from approve_and_publish_draft after an explicit confirm phrase.
export default defineConnection({
  cursorAccount: true,
  servers: ["X"],
  tools: [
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
  ],
});
