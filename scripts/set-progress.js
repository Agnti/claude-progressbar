#!/usr/bin/env node
'use strict';

const { DEFAULT_STATE, readState, writeState } = require('../lib/state.js');
const { isFeatureUnlocked } = require('../lib/license.js');

const sessionId = process.env.SESSION_ID || 'default';
const args = process.argv.slice(2);

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

if (args.length === 0 || args[0] === 'status') {
  // Report current state
  const state = readState(sessionId);
  if (!state) {
    console.log('No active session found.');
    process.exit(0);
  }
  const a = state.activity || {};
  console.log(`Session: ${state.session_id}`);
  console.log(`Tool calls: ${a.tool_calls || 0}`);
  console.log(`Files touched: ${a.unique_files || 0}`);
  if (state.milestone) {
    console.log(`Milestone: ${state.milestone.current}/${state.milestone.total} — ${state.milestone.label || '(no label)'}`);
  } else {
    console.log('Milestone: none');
  }
  if (state.plan) {
    console.log(`Plan: ${state.plan.completed_steps}/${state.plan.total_steps} steps (${state.plan.file})`);
  } else {
    console.log('Plan: none');
  }
  process.exit(0);
}

if (args[0] === 'reset') {
  const state = readState(sessionId);
  if (state) {
    state.milestone = null;
    writeState(sessionId, state);
    console.log('Milestone cleared.');
  } else {
    console.log('No active session found.');
  }
  process.exit(0);
}

// Parse: "3/7 label text" or "3 7 label text"
let current, total, label;
const slashMatch = args[0].match(/^(\d+)\/(\d+)$/);
if (slashMatch) {
  current = parseInt(slashMatch[1], 10);
  total = parseInt(slashMatch[2], 10);
  label = args.slice(1).join(' ') || null;
} else {
  current = parseInt(args[0], 10);
  total = parseInt(args[1], 10);
  label = args.slice(2).join(' ') || null;
}

if (isNaN(current) || isNaN(total) || total <= 0) {
  console.error('Usage: set-progress <current/total> [label]');
  console.error('       set-progress <current> <total> [label]');
  console.error('       set-progress reset');
  console.error('       set-progress status');
  process.exit(1);
}

if (!isFeatureUnlocked(sessionId)) {
  console.log('Milestones require a license key.');
  console.log('Add your key to ~/.claude/progressbar.license');
  console.log('Get one at: https://agnti.gumroad.com/l/progressbar');
  process.exit(0);
}

let state = readState(sessionId);
if (!state) {
  state = deepClone(DEFAULT_STATE);
  state.session_id = sessionId;
  state.activity.session_start = new Date().toISOString();
}

state.milestone = {
  current,
  total,
  label,
  set_at: new Date().toISOString(),
};

writeState(sessionId, state);
const labelStr = label ? ` — ${label}` : '';
console.log(`Progress: ${current}/${total}${labelStr}`);
