const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(os.tmpdir(), 'roamly-web');
const DIST = path.join(ROOT, 'dist');
const TARGET = path.join(DIST, 'Roamly-Web.zip');
const VERSION = '1.2.3';

function rm(p) { fs.rmSync(p, { recursive: true, force: true }); }
function mk(p) { fs.mkdirSync(p, { recursive: true }); }

// 在线托管只需要静态入口与 assets；server.js 仅用于本地预览。
rm(BUILD);
mk(BUILD);
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(BUILD, 'index.html'));
fs.cpSync(path.join(ROOT, 'assets'), path.join(BUILD, 'assets'), { recursive: true });
// 避免 GitHub Pages 走 Jekyll 处理静态资源目录
fs.writeFileSync(path.join(BUILD, '.nojekyll'), '');
fs.copyFileSync(path.join(ROOT, 'docs', '作品说明.md'), path.join(BUILD, '作品说明.md'));
fs.writeFileSync(path.join(BUILD, 'version.txt'), VERSION + String.fromCharCode(13, 10), 'ascii');

mk(DIST);
rm(TARGET);
execFileSync('powershell.exe', [
  '-NoProfile',
  '-ExecutionPolicy', 'Bypass',
  '-Command',
  "Compress-Archive -Path '" + BUILD + "\\*' -DestinationPath '" + TARGET + "' -Force"
], { stdio: 'inherit' });

const size = (fs.statSync(TARGET).size / 1024 / 1024).toFixed(2);
console.log('已生成在线演示包：' + TARGET + '（' + size + ' MB）');
console.log('上传该 zip 到 Netlify Drop / Cloudflare Pages / GitHub Pages 即可获得演示地址。');
console.log('部署步骤见 docs/在线部署说明.md。');