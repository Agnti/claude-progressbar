# claude-progressbar

A status line for Claude Code. See your context window, session activity, cost, and time — always visible, zero setup.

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

Then add the status line to `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node ~/.claude/plugins/progressbar/scripts/statusline.js"
  }
}
```

Restart Claude Code. Done.

## What You Get (Free)

| Feature | Display |
|---------|---------|
| Context window | `CTX [████░░░░] 42%` — green / yellow / red |
| Activity | `⚙ 42 calls · 3 files` |
| Cost | `$1.23` |
| Session time | `4m` |

The context bar turns yellow at 50%, red at 75%, and flashes `⚠ COMPACT` above 85% so you know when to wrap up.

## Unlock Plan Tracking + Milestones

The licensed tier adds automatic plan step detection and manual milestones.

1. Get a key at [agnti.gumroad.com/l/progressbar](https://agnti.gumroad.com/l/progressbar)
2. Activate it:
   ```bash
   echo "CPBAR-xxxx-xxxx" > ~/.claude/progressbar.license
   ```
3. Restart Claude Code.

| Feature | Free | Licensed |
|---------|------|----------|
| Context bar | ✓ | ✓ |
| Activity counter | ✓ | ✓ |
| Cost + duration | ✓ | ✓ |
| Plan step tracking | — | ✓ |
| Milestones (`/progress`) | — | ✓ |

**Plan tracking** auto-detects checkboxes in `.claude/plans/*.md` and shows `▸ 5/12 steps` as you work through them.

**Milestones** let you set custom progress markers:
```
/progress 3/7 Migrating schema
/progress reset
/progress
```

## Cross-Platform

Pure Node.js — Mac, Linux, Windows. No bash, no jq, no dependencies. Respects `NO_COLOR`.

## License

MIT
