---
name: progress
description: Set or clear a progress milestone shown in the status line
argument-hint: "[current/total label] or [reset] or [status]"
---

Run the progress milestone helper to update the status line display.

**Usage:**
- `/progress 3/7 Migrating schema` — set milestone to step 3 of 7
- `/progress reset` — clear the milestone
- `/progress` or `/progress status` — show current state

Execute this command:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/set-progress.js $ARGUMENTS
```

After running, report what the command printed. If setting a milestone, confirm it's now visible in the status line.
