# claude-progressbar

A status line for Claude Code. Context window, plan progress, milestones, session activity, cost, and time — always visible, zero config.

Free. Open source. Share it with everyone.

```
CTX [████░░░░░░░░░░░░░░░░] 22%  ⚙ 15 calls · 4 files  $0.47 2m
CTX [██████████░░░░░░░░░░] 51%  ▸ 5/12 steps  $1.89 8m
CTX [████████████████░░░░] 78%  ★ 3/7 DB migration  $3.21 15m
⚠ 91% COMPACT  ★ 6/7 Final cleanup  $4.50 22m
```

## Install

```bash
git clone https://github.com/Agnti/claude-progressbar.git ~/.claude/plugins/progressbar
```

Add the status line to `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node ~/.claude/plugins/progressbar/scripts/statusline.js"
  }
}
```

Restart Claude Code. That's it.

## What It Shows

| Feature | Display |
|---------|---------|
| Context window | `CTX [████░░░░] 42%` — green / yellow / red |
| Plan steps | `▸ 5/12 steps` — auto-detects `.claude/plans/*.md` checkboxes |
| Milestones | `★ 3/7 DB migration` — set with `/progress` |
| Activity | `⚙ 42 calls · 3 files` |
| Cost | `$1.23` |
| Session time | `4m` |

Priority: milestone > plan > activity. Context bar always shows.

The bar turns yellow at 50%, red at 75%, and flashes `⚠ COMPACT` above 85%.

## Milestones

```
/progress 3/7 Migrating schema
/progress reset
/progress
```

## Cross-Platform

Pure Node.js — Mac, Linux, Windows. No dependencies. Respects `NO_COLOR`.

## Support

This is free and always will be. If it saves you time and you want to throw a few bucks our way:

[agnti.gumroad.com/l/progressbar](https://agnti.gumroad.com/l/progressbar)

## License

MIT
