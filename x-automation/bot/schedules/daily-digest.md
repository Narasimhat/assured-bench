---
cron: "0 7 * * 1-5"
---

Run the weekday morning X digest for @ursnarsi.

1. Read recent mentions and high-signal home/timeline items with X read tools.
2. Summarize in short bullets: who, what, whether a reply is useful.
3. For at most three high-value reply opportunities, call `save_draft` with kind "post" (as replies when you have a post id). Do not publish.
4. End with the pending draft ids and remind that approval is required before any live post.
5. Never call `approve_and_publish_draft` from this schedule.
