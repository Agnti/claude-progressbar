#!/usr/bin/env node
'use strict';

const crypto = require('crypto');
const { SECRET, PREFIX } = require('../lib/license.js');

const count = parseInt(process.argv[2], 10) || 1;

for (let i = 0; i < count; i++) {
  const identifier = crypto.randomBytes(4).toString('hex');
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(identifier)
    .digest('hex')
    .slice(0, 8);
  console.log(`${PREFIX}-${identifier}-${signature}`);
}
