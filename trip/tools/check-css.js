const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'app.css'), 'utf8');

let depth = 0;
let min = 0;
for (const ch of css) {
  if (ch === '{') depth++;
  else if (ch === '}') { depth--; if (depth < min) min = depth; }
}
console.log('CSS brace depth:', depth, '| min:', min, '| chars:', css.length);

const defined = new Set();
for (const m of css.matchAll(/\.([a-zA-Z][\w-]*)/g)) defined.add(m[1]);

const files = [
  'index.html',
  'assets/js/view-planner.js',
  'assets/js/view-explore.js',
  'assets/js/view-footprint.js',
  'assets/js/view-misc.js',
  'assets/js/core.js',
  'assets/js/app.js'
];

const used = new Map();
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  for (const m of text.matchAll(/class="([^"]*)"/g)) {
    for (const cls of m[1].split(/\s+/)) {
      if (!cls || cls.includes('${') || cls.includes("'") || cls.includes('+')) continue;
      used.set(cls, (used.get(cls) || 0) + 1);
    }
  }
}

const missing = [...used.keys()].filter((c) => !defined.has(c));
console.log('class 总数:', used.size);
console.log('CSS 中未定义的 class:', missing.join(', ') || '（无）');

const ids = [];
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  for (const m of text.matchAll(/id="([a-zA-Z][\w-]*)"/g)) ids.push(file + '#' + m[1]);
}
console.log('静态 id 数量:', ids.length);