#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { DEFAULT_STATE, readState, writeState, deleteState } = require('../lib/state.js');
const { validateLicense } = require('../lib/license.js');
const { readUsage, writeUsage, shouldPromptReview, markReviewPrompted } = require('../lib/usage.js');

const MAX_FILES = 50;
const event = process.argv[2];
const sessionId = process.env.SESSION_ID || 'default';

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function scanPlanFile(projectDir) {
  const plansDir = path.join(projectDir, '.claude', 'plans');
  try {
    const files = fs.readdirSync(plansDir)
      .filter(f => f.endsWith('.md'))
      .map(f => ({
        name: f,
        full: path.join(plansDir, f),
        mtime: fs.statSync(path.join(plansDir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) return null;

    const chosen = files[0];
    const content = fs.readFileSync(chosen.full, 'utf8');
    return parsePlanContent(content, chosen.full);
  } catch {
    return null;
  }
}

function parsePlanContent(content, filePath) {
  const lines = content.split('\n');
  let total = 0;
  let completed = 0;

  // Priority 1 & 2: checkbox patterns
  for (const line of lines) {
    const unchecked = line.match(/^\s*[-*]\s*\[ \]/);
    const checked = line.match(/^\s*[-*]\s*\[x\]/i);
    const numUnchecked = line.match(/^\s*\d+\.\s*\[ \]/);
    const numChecked = line.match(/^\s*\d+\.\s*\[x\]/i);

    if (unchecked || numUnchecked) {
      total++;
    } else if (checked || numChecked) {
      total++;
      completed++;
    }
  }

  // Priority 3: numbered headers if no checkboxes found
  if (total === 0) {
    for (const line of lines) {
      if (line.match(/^#{1,4}\s+\d+[\.\)]/)) {
        total++;
      }
    }
    // No completion tracking for numbered headers
    completed = 0;
  }

  if (total === 0) return null;

  return {
    file: filePath,
    total_steps: total,
    completed_steps: completed,
    last_scanned: new Date().toISOString(),
  };
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

(async () => {
  try {
    const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();

    if (event === 'session_start') {
      const state = deepClone(DEFAULT_STATE);
      state.session_id = sessionId;
      state.activity.session_start = new Date().toISOString();

      // Validate license
      state.licensed = validateLicense();

      // Scan for plan files
      const plan = scanPlanFile(projectDir);
      if (plan) state.plan = plan;

      writeState(sessionId, state);

      // Persistent usage tracking — increment sessions, check review trigger
      const usage = readUsage();
      usage.sessions++;
      writeUsage(usage);

      if (shouldPromptReview()) {
        const { exec } = require('child_process');
        const reviewUrl = 'https://agnti.gumroad.com/l/progressbar#reviews';
        process.stderr.write(`Enjoying progressbar? Opening review page... ${reviewUrl}\n`);
        if (process.platform === 'darwin')       exec(`open "${reviewUrl}"`);
        else if (process.platform === 'win32')   exec(`start "" "${reviewUrl}"`);
        else                                     exec(`xdg-open "${reviewUrl}"`);
        markReviewPrompted();
      }

      process.exit(0);
    }

    if (event === 'session_end') {
      deleteState(sessionId);
      process.exit(0);
    }

    if (event === 'post_tool_use') {
      let state = readState(sessionId);
      if (!state) {
        state = deepClone(DEFAULT_STATE);
        state.session_id = sessionId;
        state.activity.session_start = new Date().toISOString();
      }

      // Parse stdin for tool info
      let input = {};
      const raw = readStdin();
      if (raw) {
        try { input = JSON.parse(raw); } catch {}
      }

      state.activity.tool_calls++;
      const toolName = input.tool_name || '';
      state.activity.last_tool = toolName;

      // Track files from edit/write tools
      const toolInput = input.tool_input || {};
      const filePath = toolInput.file_path;
      if (filePath && /Edit|Write|MultiEdit/i.test(toolName)) {
        if (!state.activity.files_touched.includes(filePath)) {
          state.activity.files_touched.push(filePath);
          if (state.activity.files_touched.length > MAX_FILES) {
            state.activity.files_touched.shift();
          }
        }
        state.activity.unique_files = state.activity.files_touched.length;
      }

      // Re-scan plan if we have one and a file-editing tool was used
      if (state.plan && /Edit|Write|MultiEdit/i.test(toolName)) {
        try {
          const content = fs.readFileSync(state.plan.file, 'utf8');
          const updated = parsePlanContent(content, state.plan.file);
          if (updated) state.plan = updated;
        } catch {}
      }

      writeState(sessionId, state);

      // Persistent usage tracking — increment total tool calls
      const usage = readUsage();
      usage.total_tool_calls++;
      writeUsage(usage);

      process.exit(0);
    }

    // Unknown event — exit cleanly
    process.exit(0);
  } catch {
    // Never block Claude
    process.exit(0);
  }
})();
