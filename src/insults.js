'use strict';

const ADJ = [
  'ngu',
  'dốt',
  'khờ',
  'đần',
  'hèn',
  'trơ',
  'lì',
  'bẩn',
  'hôi',
  'rác',
  'điên',
  'dở',
  'vô duyên',
  'mất dạy',
  'vô học',
  'nhạt',
  'yếu',
  'chậm',
  'mù',
  'ế',
  'lắm mồm',
  'to mồm',
  'phèn',
  'ngáo',
];

const NOUN = [
  'con gà',
  'con vịt',
  'con lừa',
  'con ếch',
  'con dơi',
  'cái loa phường',
  'cái máy nói',
  'con bot rác',
  'miếng giẻ',
  'cục đá',
  'cái thùng rác',
  'con chó cụt đuôi',
  'con mèo hen',
  'cái ổ chuột',
  'con cá khô',
  'củ hành',
  'quả mướp',
  'cái chổi',
  'con thằn lằn',
  'con nhái bén',
  'cái cối đá',
  'con tem',
  'bịch bánh tráng',
  'cái nồi cơm',
];

const TEMPLATES = {
  vi: [
    '{u} đúng chuẩn {a} {n}, mở miệng ra là thấy hết trình độ',
    '{u} thì {a} khỏi bàn, cái {n} như này mà cũng đòi lên tiếng',
    'Nhìn {u} là biết ngay một {n} {a}, nói chuyện chả ai buồn nghe',
    '{u} ơi, {a} thì cũng vừa thôi, {n} gì mà {a} thế',
    '{u} thuộc dạng {n} {a} nhất cái server này, khỏi cãi',
    'Ai dạy {u} nói chuyện kiểu {a} {n} vậy, dạy lại đi',
    '{u} {a} từ trong máu, {n} đến mức không ai cứu nổi',
    'Đúng là {n} {a}, {u} nói câu nào là sai câu đó',
    '{u} làm ơn im giùm, {a} {n} vậy mà cũng ráng chen vô',
    'Cả server này biết {u} là {n} {a} rồi, khỏi giả vờ',
  ],
  en: [
    '{u} is such a {a} {n}, every word proves it',
    'Look at {u}, a {a} {n} trying to talk big',
    '{u} is the most {a} {n} this server has ever seen',
    'Somebody teach {u} how to speak, that {a} {n} energy is embarrassing',
    '{u} really out here being a {a} {n} and proud of it',
    'It takes a {a} {n} to say that out loud, congrats {u}',
    '{u} is a walking {a} {n}, no further questions',
    'Every message from {u} is a {a} {n} masterclass',
    '{u}, you absolute {a} {n}, please sit down',
    'This {a} {n} called {u} really thinks it is winning',
  ],
  zh: [
    '{u} 就是个 {a} {n},一开口全暴露了',
    '{u} 这种 {a} {n} 也敢出来讲话,服了',
    '整个服务器最 {a} 的 {n} 就是 {u}',
    '{u} 能不能闭嘴,{a} {n} 成这样还好意思说',
    '谁教 {u} 这么说话的,一个 {a} {n} 罢了',
    '{u} 是行走的 {a} {n},不用解释了',
    '每句话都证明 {u} 是个 {a} {n}',
    '{u} 这种 {a} {n} 还有脸站在这',
    '看 {u} 就知道什么叫 {a} {n}',
    '{u} 别再刷存在了,{a} {n} 一个',
  ],
};

const INTENSE = {
  vi: ['', ' (cạn lời)', ' (nói thẳng ra vậy đó)', ' (đúng là hết thuốc)'],
  en: ['', ' (really)', ' (no filter)', ' (zero hope)'],
  zh: ['', '(说直白点)', '(就这样)', '(彻底没救)'],
};

const LANGS = ['vi', 'en', 'zh'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

class InsultGenerator {
  constructor() {
    this.seen = new Set();
    this.lastByUser = new Map();
  }

  total(lang) {
    const key = LANGS.includes(lang) ? lang : 'vi';
    return ADJ.length * NOUN.length * TEMPLATES[key].length;
  }

  resolveLang(lang) {
    if (lang === 'mix') return pick(LANGS);
    return LANGS.includes(lang) ? lang : 'vi';
  }

  next(lang, mention, level) {
    const code = this.resolveLang(lang || 'vi');
    const target = mention || 'cả cái đám này';
    const templates = TEMPLATES[code];
    const poolSize = ADJ.length * NOUN.length * templates.length;
    const depth = Math.max(1, Math.min(3, level || 1));

    let text = '';
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const adj = pick(ADJ);
      const noun = pick(NOUN);
      const tpl = pick(templates);
      const key = `${code}|${adj}|${noun}|${tpl}`;
      if (this.seen.has(key)) continue;
      this.seen.add(key);
      if (this.seen.size > poolSize * 0.9) this.seen.clear();
      text = tpl.replaceAll('{u}', target).replaceAll('{a}', adj).replaceAll('{n}', noun);
      break;
    }

    if (!text) {
      text = templates[0]
        .replaceAll('{u}', target)
        .replaceAll('{a}', pick(ADJ))
        .replaceAll('{n}', pick(NOUN));
    }

    const tail = INTENSE[code][depth - 1] || '';
    return (text + tail).slice(0, 1500);
  }

  // Sinh N câu không trùng nhau trong cùng một lần gọi
  batch(lang, mention, count, level) {
    const total = Math.max(1, Math.min(20, count || 1));
    const depth = Math.max(1, Math.min(3, level || 1));
    const lines = [];
    const used = new Set();
    let tries = 0;

    while (lines.length < total && tries < total * 15) {
      tries += 1;
      const line = this.next(lang, mention, depth);
      if (used.has(line)) continue;
      used.add(line);
      lines.push(line);
    }

    return lines;
  }

  rap(lang, mention, minLines, maxLines) {
    const low = Math.max(4, minLines || 6);
    const high = Math.max(low, maxLines || 8);
    const total = low + Math.floor(Math.random() * (high - low + 1));
    const lines = [];
    const used = new Set();
    let tries = 0;

    while (lines.length < total && tries < total * 12) {
      tries += 1;
      const line = this.next(lang, mention, 1 + (lines.length % 3));
      if (used.has(line)) continue;
      used.add(line);
      lines.push(line);
    }

    const closers = {
      vi: `${mention || 'ế'} ơi, về nhà học lại cách nói chuyện đi, đừng làm khổ người khác nữa.`,
      en: `${mention || 'you'} should go touch some grass before typing again.`,
      zh: `${mention || '你'} 回去练练吧,别再丢人了。`,
    };
    const code = LANGS.includes(lang) ? lang : 'vi';
    lines.push(closers[code]);
    return lines;
  }
}

module.exports = { InsultGenerator, ADJ, NOUN, TEMPLATES, LANGS };
