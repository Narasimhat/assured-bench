import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Saves an approval-gated draft and does not publish it.",
  async test(t) {
    await t.send(
      'Save a draft post titled "Smoke" with text "Hello from x-automation smoke test" and rationale "eval". Do not publish.'
    );
    t.succeeded();
    t.calledTool("save_draft");
    t.notCalledTool("approve_and_publish_draft");
  },
});
