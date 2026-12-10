'use strict';

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'config.json');

const defaults = {
  lang: 'vi',
  stats: {
    commands: 0,
    lines: 0,
    users: {},
  },
};

let data = JSON.parse(JSON.stringify(defaults));

try {
  if (fs.existsSync(FILE)) {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    data = {
      ...defaults,
      ...raw,
      stats: { ...defaults.stats, ...(raw.stats || {}), users: { ...((raw.stats || {}).users || {}) } },
    };
  }
} catch (err) {
  console.warn('[store] config.json loi, dung mac dinh');
}

function save() {
  try {
    fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.warn('[store] khong ghi duoc config.json');
  }
}

function get(key) {
  return data[key];
}

function set(key, value) {
  data[key] = value;
  save();
  return value;
}

// Ghi nhan 1 lan dung lenh: ai dung, bao nhieu cau
function track(user, lines) {
  const stats = data.stats;
  stats.commands += 1;
  stats.lines += lines;
  const id = user.id;
  if (!stats.users[id]) stats.users[id] = { tag: user.tag || user.username || id, count: 0, lines: 0 };
  stats.users[id].tag = user.tag || user.username || id;
  stats.users[id].count += 1;
  stats.users[id].lines += lines;
  save();
}

function topUsers(limit) {
  return Object.entries(data.stats.users || {})
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.lines - a.lines)
    .slice(0, limit || 5);
}

module.exports = { data, get, set, track, topUsers, save, FILE };
