'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  token: (process.env.BOT_TOKEN || '').trim(),
  prefix: (process.env.PREFIX || '!').trim() || '!',
  cooldownMs: Math.max(0, parseInt(process.env.COOLDOWN_MS || '1200', 10) || 1200),
};
