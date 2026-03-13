#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { readState } = require('../lib/state.js');

const sessionId = process.env.SESSION_ID || 'default';
const noColor = !!process.env.NO_COLOR;
const cols = process.stdout.columns || 80;

// ANSI helpers
const ESC = '\x1b[';
const RESET = `${ESC}0m`;
const BOLD = `${ESC}1m`;
const DIM = `${ESC}2m`;
const GREEN = `${ESC}32m`;
const YELLOW = `${ESC}33m`;
const RED = `${ESC}31m`;
const CYAN = `${ESC}36m`;
const WHITE = `${ESC}37m`;

function c(color, text) {
  if (noColor) return text;
  return `${color}${text}${RESET}`;
}

function contextColor(pct) {
  if (pct >= 75) return RED;
  if (pct >= 50) return YELLOW;
  return GREEN;
}

function buildBar(pct, width) {
  const filled = Math.round((pct / 100) * width);
  const empty = width - filled;
  const color = contextColor(pct);
  return c(color, '█'.repeat(filled)) + c(DIM, '░'.repeat(empty));
}

function formatDuration(startIso) {
  if (!startIso) return '';
  const ms = Date.now() - new Date(startIso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h${mins % 60}m`;
}

function formatCost(usd) {
  if (usd == null) return '';
  return `$${usd.toFixed(2)}`;
}

function truncate(str, max) {
  if (str.length <= max) return str;
  return str.slice(0, max - 1) + '…';
}

// Read stdin (Claude Code pipes JSON)
let stdinData = {};
try {
  const raw = fs.readFileSync(0, 'utf8');
  if (raw) stdinData = JSON.parse(raw);
} catch {}

// Read state file
const state = readState(sessionId);

// Extract context window info from stdin
const ctxWindow = stdinData.context_window || {};
const ctxPct = Math.round(ctxWindow.used_percentage || 0);
const costData = stdinData.cost || {};
const totalCost = costData.total_cost_usd;

// Track first 75% context crossing for review prompt
if (ctxPct >= 75) {
  const { readUsage, writeUsage } = require('../lib/usage.js');
  const usage = readUsage();
  if (!usage.hit_75_pct) {
    usage.hit_75_pct = true;
    writeUsage(usage);
  }
}

// Zone 1: Context bar
let zone1;
const ctxClr = contextColor(ctxPct);
const isWarning = ctxPct > 85;

if (isWarning) {
  zone1 = c(RED + BOLD, `⚠ ${ctxPct}% COMPACT`);
} else if (cols >= 100) {
  const barWidth = 20;
  zone1 = `CTX [${buildBar(ctxPct, barWidth)}] ${c(ctxClr, ctxPct + '%')}`;
} else if (cols >= 80) {
  const barWidth = 12;
  zone1 = `[${buildBar(ctxPct, barWidth)}] ${c(ctxClr, ctxPct + '%')}`;
} else {
  zone1 = `CTX ${c(ctxClr, ctxPct + '%')}`;
}

// Zone 2: Primary indicator (priority: licensed milestone > licensed plan > activity)
let zone2 = '';
if (state) {
  const licensed = !!state.licensed;
  if (licensed && state.milestone) {
    const m = state.milestone;
    const label = m.label ? ` ${truncate(m.label, 25)}` : '';
    zone2 = c(CYAN + BOLD, `★ ${m.current}/${m.total}`) + c(WHITE, label);
  } else if (licensed && state.plan && state.plan.total_steps > 0) {
    zone2 = c(CYAN, `▸ ${state.plan.completed_steps}/${state.plan.total_steps} steps`);
  } else {
    const a = state.activity || {};
    const calls = a.tool_calls || 0;
    const files = a.unique_files || a.files_touched?.length || 0;
    if (cols < 80) {
      zone2 = c(DIM, `⚙ ${calls} · ${files}f`);
    } else {
      zone2 = c(DIM, `⚙ ${calls} calls · ${files} files`);
    }
  }
} else {
  zone2 = c(DIM, '⚙ 0 calls · 0 files');
}

// Zone 3: Cost + duration (rightmost)
let zone3 = '';
const costStr = formatCost(totalCost);
const durStr = state?.activity?.session_start ? formatDuration(state.activity.session_start) : '';
const parts = [costStr, durStr].filter(Boolean);
if (parts.length > 0) {
  zone3 = c(DIM, parts.join(' '));
}

// Assemble
const output = [zone1, zone2, zone3].filter(Boolean).join('  ');
process.stdout.write(output);
