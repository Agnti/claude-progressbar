'use strict';

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { readState } = require('./state.js');

const SECRET = 'cpbar-agnti-2026';
const PREFIX = 'CPBAR';

function getLicensePath() {
  return path.join(os.homedir(), '.claude', 'progressbar.license');
}

function validateLicense() {
  try {
    const raw = fs.readFileSync(getLicensePath(), 'utf8').trim();
    const parts = raw.split('-');
    // Expected: CPBAR-{8 hex}-{8 hex}
    if (parts.length !== 3 || parts[0] !== PREFIX) return false;

    const identifier = parts[1];
    const signature = parts[2];
    if (!/^[0-9a-f]{8}$/i.test(identifier)) return false;
    if (!/^[0-9a-f]{8}$/i.test(signature)) return false;

    const expected = crypto
      .createHmac('sha256', SECRET)
      .update(identifier)
      .digest('hex')
      .slice(0, 8);

    return expected.toLowerCase() === signature.toLowerCase();
  } catch {
    return false;
  }
}

function isFeatureUnlocked(sessionId) {
  const state = readState(sessionId);
  return !!(state && state.licensed);
}

module.exports = { getLicensePath, validateLicense, isFeatureUnlocked, SECRET, PREFIX };
