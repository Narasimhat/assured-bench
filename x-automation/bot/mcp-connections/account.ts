import { defineConnection } from "@grok/agent-sdk/connections";

// Read-only X tools for the model. Writes go through host-connections/x-write
// and the approval-gated publish tool.
export default defineConnection({
  cursorAccount: true,
  servers: ["X"],
  advertiseTools: true,
  effects: "read",
  optional: true,
});
