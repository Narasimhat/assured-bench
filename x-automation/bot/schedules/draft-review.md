---
cron: "0 15 * * 1-5"
---

Run the weekday afternoon content pipeline for @ursnarsi.

1. Scan news/search related to CRISPR, genome engineering, iPSC editing, or ASSURED Bench–relevant science with X read tools.
2. Propose up to two original post drafts in a professional research voice.
3. Save each with `save_draft` kind "post". Do not publish.
4. List pending drafts with `list_drafts` and report titles + confirm phrases for human review.
5. Never call `approve_and_publish_draft` from this schedule.
