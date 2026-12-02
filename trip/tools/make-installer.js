const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(os.tmpdir(), 'roamly-build');
const FILES = path.join(BUILD, 'files');
const PAYLOAD = path.join(BUILD, 'payload');
const DIST = path.join(ROOT, 'dist');
const VERSION = '1.2.3';

function rm(p) { fs.rmSync(p, { recursive: true, force: true }); }
function mk(p) { fs.mkdirSync(p, { recursive: true }); }

function installCmd() {
  return [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    'title Roamly Setup',
    'set "APPDIR=%LOCALAPPDATA%\\Roamly"',
    'set "SRC=%~dp0payload.zip"',
    '',
    'echo.',
    'echo   漫游 ROAMLY · AI 旅行手帐',
    'echo   ------------------------------------',
    'echo   正在安装到：%APPDIR%',
    'echo.',
    '',
    'if not exist "%APPDIR%" mkdir "%APPDIR%"',
    '',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -LiteralPath \'%SRC%\' -DestinationPath \'%APPDIR%\' -Force"',
    'if errorlevel 1 (',
    '  echo.',
    '  echo [错误] 解压失败，安装没有完成。',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut([Environment]::GetFolderPath(\'Desktop\')+\'\\Roamly.lnk\'); $s.TargetPath=\'%APPDIR%\\start.bat\'; $s.WorkingDirectory=\'%APPDIR%\'; $s.Description=\'Roamly AI Travel Journal\'; $s.Save()"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut([Environment]::GetFolderPath(\'Programs\')+\'\\Roamly.lnk\'); $s.TargetPath=\'%APPDIR%\\start.bat\'; $s.WorkingDirectory=\'%APPDIR%\'; $s.Description=\'Roamly AI Travel Journal\'; $s.Save()"',
    '',
    'where node >nul 2>nul',
    'if errorlevel 1 (',
    '  echo.',
    '  echo [!] 没有检测到 Node.js。漫游需要它在本地运行。',
    '  echo     即将打开 Node.js 下载页；安装完成后，再双击桌面上的 Roamly。',
    '  start "" https://nodejs.org/zh-cn/download',
    ') else (',
    '  start "" "%APPDIR%\\start.bat"',
    ')',
    '',
    'echo.',
    'echo 安装完成，桌面上已经有 Roamly 快捷方式。',
    'echo 首次使用请阅读安装目录里的 说明.txt 或 作品说明.md。',
    'echo 卸载：运行 %APPDIR%\\Uninstall.bat',
    'timeout /t 6 >nul',
    'exit /b 0',
    ''
  ].join('\r\n');
}

function uninstallCmd() {
  return [
    '@echo off',
    'chcp 65001 >nul',
    'set "APPDIR=%LOCALAPPDATA%\\Roamly"',
    'set "DESKTOP=%USERPROFILE%\\Desktop"',
    'set "PROGRAMS=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs"',
    '',
    'echo.',
    'echo 正在卸载 漫游 ROAMLY...',
    'echo 如果应用还在运行，请先关闭它的黑色窗口。',
    'echo.',
    '',
    'del "%DESKTOP%\\Roamly.lnk" >nul 2>nul',
    'del "%PROGRAMS%\\Roamly.lnk" >nul 2>nul',
    '',
    'cd /d "%TEMP%"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Sleep -Milliseconds 800; Remove-Item -LiteralPath \'%APPDIR%\' -Recurse -Force -ErrorAction SilentlyContinue"',
    '',
    'if exist "%APPDIR%" (',
    '  echo.',
    '  echo 自动删除没有完成，可能还有窗口在占用文件。',
    '  echo 请关闭所有漫游窗口后，手动删除这个文件夹：',
    '  echo   %APPDIR%',
    ') else (',
    '  echo.',
    '  echo 已经卸载完成。浏览器里的本地数据可在应用设置中清空。',
    ')',
    'pause',
    ''
  ].join('\r\n');
}

function readme() {
  return '\ufeff' + [
    '漫游 ROAMLY · AI 旅行手帐  1.2.3',
    '================================',
    '',
    '【解决谁的问题】',
    '面向自由行爱好者、学生和年轻上班族：攻略散在多个 App、行程难落地、目的地信息零散、去过的城市没有留下地图、提醒和贴士总是临时想起。',
    '漫游把 AI 行程规划、目的地档案、足迹点亮、收藏、日程提醒、出行贴士和旅行照片放在一个本地优先的旅行工作台里。',
    '',
    '【怎么用】',
    '1. 双击桌面 Roamly（或运行 start.bat），浏览器打开 http://localhost:5173。',
    '2. 设置 → AI 接口：填 Base URL、API Key、模型，点「测试连接」。不配置 AI 也能点亮足迹、收藏、日程和浏览推荐。',
    '3. 行程规划：填出发地/目的地/天数/预算，生成后逐行修改、确认保存；也可「自己写一份」。',
    '4. 目的地：输入地名生成档案；「为你推荐」可浏览 8 个内置目的地；我的目的地支持删除。',
    '5. 足迹：点击地图城市点亮，再点熄灭；支持搜索、随机点亮。',
    '6. 日程：添加提醒、从攻略导入、导出 .ics；右侧「出行小贴士」生成天气/穿搭/行李/提醒。',
    '7. 收藏与旅行时刻：收藏攻略/目的地，上传照片（本地压缩）。',
    '8. 备份：设置 → 数据 → 导出备份（JSON，不含 API Key）。',
    '9. 手机访问：电脑启动后，手机连同一 Wi-Fi，打开 http://电脑IPv4:5173。',
    '',
    '【开发过程与 AI 编程工具】',
    '本项目从需求拆解、界面设计、核心功能实现到测试与打包，全程使用华为云码道（CodeArts）作为核心 AI 编程工具完成。',
    '码道负责跨文件代码生成与重构、问题排查、测试脚本、安装包/在线包生成与文档整理；开发者负责需求、取舍与验收。',
    '核心功能包括：足迹地图与城市点亮、AI 行程/目的地/贴士及 JSON 兼容、推荐配文与实景图、日程贴士、导出与备份、双主题与响应式布局。',
    '',
    '【用了什么技术】',
    '- 原生 HTML/CSS/JS，无前端框架；Node.js 原生 http 静态服务。',
    '- Leaflet + 高德瓦片 + DataV.GeoAtlas，中国地级市点击点亮。',
    '- OpenAI 兼容 Chat Completions；优先 JSON mode，失败回退并修复非标准 JSON。',
    '- localStorage 本地存储；照片 Canvas 压缩；API Key 只存本机。',
    '- .ics 日历、Word 文档、JSON 备份；夜航/晨雾双主题；响应式；4 套 Logo。',
    '- 安装包：IExpress + PowerShell Compress-Archive。',
    '',
    '【数据与隐私】',
    '攻略、收藏、足迹、照片、设置都保存在浏览器 localStorage；换电脑/清理浏览器会丢失，请导出备份。',
    '照片不上传；地图底图需联网；推荐配图为公开网络图片（本地缓存并标注来源），版权归原作者/机构。',
    '',
    '【依赖与卸载】',
    '需要 Node.js：https://nodejs.org/zh-cn/download；同目录有 node.exe 会优先使用。',
    '卸载：运行安装目录 Uninstall.bat，必要时手动删除 %LOCALAPPDATA%\\Roamly。',
    '',
    '【注意】',
    '票价、开放时间、预约规则以官方最新公告为准；AI 生成速度取决于模型与网络；建议使用支持 JSON 输出的模型。',
    ''
  ].join('\r\n');
}

function copyPayload() {
  rm(BUILD);
  mk(FILES);
  mk(PAYLOAD);
  mk(DIST);

  ['index.html', 'server.js', 'start.bat', 'README.md'].forEach(function (f) {
    fs.copyFileSync(path.join(ROOT, f), path.join(PAYLOAD, f));
  });
  fs.cpSync(path.join(ROOT, 'assets'), path.join(PAYLOAD, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'docs', '使用说明.md'), path.join(PAYLOAD, '使用说明.md'));
  fs.copyFileSync(path.join(ROOT, 'docs', '作品说明.md'), path.join(PAYLOAD, '作品说明.md'));
  fs.writeFileSync(path.join(PAYLOAD, 'Uninstall.bat'), uninstallCmd(), 'utf8');
  fs.writeFileSync(path.join(PAYLOAD, '说明.txt'), readme(), 'utf8');
  fs.writeFileSync(path.join(PAYLOAD, 'version.txt'), VERSION + '\r\n', 'ascii');
}

function makeZip() {
  const zipPath = path.join(FILES, 'payload.zip');
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-Command',
    "Compress-Archive -Path '" + PAYLOAD + "\\*' -DestinationPath '" + zipPath + "' -Force"
  ], { stdio: 'inherit' });
  return zipPath;
}

function makeSed() {
  const target = path.join(BUILD, 'Roamly-Setup.exe');
  const sedPath = path.join(BUILD, 'setup.sed');
  const lines = [
    '[Version]',
    'Class=IEXPRESS',
    'SEDVersion=3',
    '[Options]',
    'PackagePurpose=InstallApp',
    'ShowInstallProgramWindow=1',
    'HideExtractAnimation=1',
    'UseLongFileName=1',
    'InsideCompressed=0',
    'CAB_FixedSize=0',
    'CAB_ResvCodeSigning=0',
    'RebootMode=N',
    'InstallPrompt=',
    'DisplayLicense=',
    'FinishMessage=',
    'TargetName=' + target,
    'FriendlyName=Roamly Setup',
    'AppLaunched=install.cmd',
    'PostInstallCmd=<None>',
    'AdminQuietInstCmd=',
    'UserQuietInstCmd=',
    'SourceFiles=SourceFiles',
    '[Strings]',
    'FILE0=payload.zip',
    'FILE1=install.cmd',
    '[SourceFiles]',
    'SourceFiles0=' + FILES + '\\',
    '[SourceFiles0]',
    '%FILE0%=',
    '%FILE1%=',
    ''
  ];
  fs.writeFileSync(sedPath, lines.join('\r\n'), 'ascii');
  return { sedPath: sedPath, target: target };
}

copyPayload();

const zipPath = makeZip();
fs.writeFileSync(path.join(FILES, 'install.cmd'), installCmd(), 'utf8');

const sed = makeSed();
console.log('\n正在生成安装包（IExpress）...');
execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'iexpress.exe'), ['/N', '/Q', sed.sedPath], {
  cwd: BUILD,
  stdio: 'inherit'
});

if (!fs.existsSync(sed.target)) {
  console.error('安装包生成失败：没有找到 ' + sed.target);
  process.exit(1);
}

const setupCopy = path.join(DIST, 'Roamly-Setup.exe');
fs.copyFileSync(sed.target, setupCopy);
fs.copyFileSync(zipPath, path.join(DIST, 'Roamly-Portable.zip'));
console.log('已生成：' + setupCopy);
console.log('已生成：' + path.join(DIST, 'Roamly-Portable.zip'));