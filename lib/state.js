const os = require('os');
const fs = require('fs');
const path = require('path');

const DEFAULT_STATE = {
  version: 1,
  session_id: null,
  updated_at: null,
  activity: {
    tool_calls: 0,
    files_touched: [],
    unique_files: 0,
    last_tool: null,
    session_start: null,
  },
  milestone: null,
  plan: null,
};

function getStatePath(sessionId) {
  return path.join(os.tmpdir(), `claude-progress-${sessionId}.json`);
}

function readState(sessionId) {
  const p = getStatePath(sessionId);
  try {
    const raw = fs.readFileSync(p, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeState(sessionId, state) {
  const target = getStatePath(sessionId);
  const tmp = target + '.tmp';
  state.updated_at = new Date().toISOString();
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  // Windows-safe atomic rename: remove target first to avoid EPERM
  try { fs.unlinkSync(target); } catch {}
  fs.renameSync(tmp, target);
}

function deleteState(sessionId) {
  try { fs.unlinkSync(getStatePath(sessionId)); } catch {}
}

module.exports = { DEFAULT_STATE, getStatePath, readState, writeState, deleteState };
