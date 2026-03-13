const os = require('os');
const fs = require('fs');
const path = require('path');

const USAGE_PATH = path.join(os.homedir(), '.claude', 'progressbar.usage');

const DEFAULT_USAGE = {
  total_tool_calls: 0,
  sessions: 0,
  hit_75_pct: false,
  review_prompted: false,
};

function readUsage() {
  try {
    const raw = fs.readFileSync(USAGE_PATH, 'utf8');
    return { ...DEFAULT_USAGE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_USAGE };
  }
}

function writeUsage(data) {
  const tmp = USAGE_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  try { fs.unlinkSync(USAGE_PATH); } catch {}
  fs.renameSync(tmp, USAGE_PATH);
}

function shouldPromptReview() {
  const usage = readUsage();
  if (usage.review_prompted) return false;
  return usage.total_tool_calls >= 50 || usage.hit_75_pct;
}

function markReviewPrompted() {
  const usage = readUsage();
  usage.review_prompted = true;
  writeUsage(usage);
}

module.exports = { USAGE_PATH, DEFAULT_USAGE, readUsage, writeUsage, shouldPromptReview, markReviewPrompted };
