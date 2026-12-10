'use strict';

const { Client, GatewayIntentBits, Partials, EmbedBuilder, ActivityType } = require('discord.js');
const config = require('./config');
const store = require('./store');
const { InsultGenerator, LANGS } = require('./insults');

if (!config.token) {
  console.error('[!] Thiếu BOT_TOKEN. Tạo file .env từ .env.example rồi điền token vào.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel, Partials.Message],
});

const insults = new InsultGenerator();
const cooldown = new Map();

const HELP = [
  '**Lệnh chửi** (ai cũng dùng được)',
  '`!chui @user` — 1 câu, level mặc định',
  '`!chui @user 5` — 5 câu liền',
  '`!chui @user 3 3` — 3 câu, level 3 (nặng nhất)',
  '`!rap @user` — nguyên một tràng 6-8 câu + câu kết',
  '`!lang vi|en|zh|mix` — đổi giọng chửi (mix = trộn cả 3)',
  '',
  '**Mẹo**: reply vào tin nhắn của ai rồi gõ `!chui` là chửi thẳng người đó, khỏi cần tag.',
  '',
  '**Khác**',
  '`!stats` — thống kê bot đã chửi bao nhiêu câu',
  '`!help` — bảng này',
].join('\n');

function num(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

// Lấy người bị chửi: ưu tiên tag, không có thì lấy người đang được reply
async function resolveTarget(message) {
  const mentioned = message.mentions.members?.first();
  if (mentioned) return mentioned;
  if (message.reference?.messageId) {
    try {
      const ref = await message.fetchReference();
      if (ref?.author && !ref.author.bot) {
        return ref.member || { id: ref.author.id, user: ref.author };
      }
    } catch (err) {
      return null;
    }
  }
  return null;
}

async function reply(message, text) {
  try {
    await message.reply({
      content: String(text).slice(0, 1900),
      allowedMentions: { repliedUser: false, parse: [] },
    });
  } catch (err) {
    // bỏ qua
  }
}

// Chia câu thành nhiều tin nếu dài quá 1900 ký tự
function chunks(lines, max) {
  const out = [];
  let current = '';
  for (const line of lines) {
    const next = current ? `${current}\n${line}` : line;
    if (next.length > max && current) {
      out.push(current);
      current = line;
    } else {
      current = next;
    }
  }
  if (current) out.push(current);
  return out;
}

async function sendCurse(message, target, lines) {
  for (const part of chunks(lines, 1900)) {
    await message.channel.send({
      content: part,
      allowedMentions: { users: [target.id], parse: [] },
    });
  }
}

client.on('ready', () => {
  console.log(`[ok] ${client.user.tag} online — prefix "${config.prefix}" · lang ${store.get('lang') || 'vi'}`);
  client.user.setActivity('!help', { type: ActivityType.Watching });
});

client.on('messageCreate', async (message) => {
  if (!message.guild || message.author.bot) return;
  if (!message.content.startsWith(config.prefix)) return;

  const raw = message.content.slice(config.prefix.length).trim();
  const [command, ...args] = raw.split(/\s+/);
  const cmd = (command || '').toLowerCase();

  try {
    if (cmd === 'help') {
      await reply(message, HELP);
      return;
    }

    if (cmd === 'chui' || cmd === 'rap') {
      const wait = config.cooldownMs;
      const last = cooldown.get(message.author.id) || 0;
      if (wait && Date.now() - last < wait) return;
      cooldown.set(message.author.id, Date.now());

      const target = await resolveTarget(message);
      if (!target) {
        await reply(message, cmd === 'rap'
          ? 'Dùng: `!rap @user` (hoặc reply tin nhắn của người đó rồi gõ `!rap`)'
          : 'Dùng: `!chui @user [số_câu] [level 1-3]` (hoặc reply tin nhắn của người đó rồi gõ `!chui`)');
        return;
      }

      const lang = store.get('lang') || 'vi';
      const mention = `<@${target.id}>`;

      let lines;
      if (cmd === 'rap') {
        lines = insults.rap(lang, mention, 6, 8);
      } else {
        const count = Math.max(1, Math.min(20, num(args[1], num(args[0], 1))));
        const level = Math.max(1, Math.min(3, num(args[2], 1)));
        lines = insults.batch(lang, mention, count, level);
      }

      await sendCurse(message, target, lines);
      store.track(message.author, lines.length);
      return;
    }

    if (cmd === 'lang') {
      const value = (args[0] || '').toLowerCase();
      if (!LANGS.includes(value) && value !== 'mix') {
        await reply(message, `Chọn: ${[...LANGS, 'mix'].join(' / ')}`);
        return;
      }
      store.set('lang', value);
      await reply(message, `Đã đổi giọng chửi: **${value}**`);
      return;
    }

    if (cmd === 'stats') {
      const s = store.get('stats') || { commands: 0, lines: 0, users: {} };
      const top = store.topUsers(5);
      const embed = new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle('📊 Thống kê bot chửi')
        .addFields(
          { name: 'Ngôn ngữ', value: store.get('lang') || 'vi', inline: true },
          { name: 'Số lệnh đã chạy', value: String(s.commands || 0), inline: true },
          { name: 'Tổng câu đã chửi', value: String(s.lines || 0), inline: true }
        )
        .setTimestamp();

      if (top.length) {
        embed.addFields({
          name: 'Top 5 người chửi nhiều nhất',
          value: top.map((u, i) => `${i + 1}. ${u.tag} — ${u.lines} câu (${u.count} lần)`).join('\n').slice(0, 1000),
        });
      }

      await message.channel.send({ embeds: [embed] });
      return;
    }

    if (!cmd) return;
    await reply(message, `Không có lệnh \`${cmd}\`. Gõ \`!help\` để xem danh sách.`);
  } catch (err) {
    console.error(`[${cmd}]`, err.message);
    await reply(message, `❌ Lỗi: ${String(err.message).slice(0, 300)}`);
  }
});

client.on('error', (err) => console.error('[client error]', err.message));

client.login(config.token).catch((err) => {
  console.error('[!] Đăng nhập thất bại:', err.message);
  process.exit(1);
});
