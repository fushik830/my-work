@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_CMD=node"
if exist "%~dp0node.exe" set "NODE_CMD=%~dp0node.exe"

if /i "%NODE_CMD%"=="node" (
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo 没有找到 Node.js。
    echo 请先安装 Node.js，或把 node.exe 放进本文件夹。
    echo 正在打开下载页...
    echo.
    start "" https://nodejs.org/zh-cn/download
    pause
    exit /b 1
  )
)

echo.
echo   漫游 ROAMLY · AI 旅行手帐
echo   ------------------------------------
echo   正在启动本地服务...
echo   浏览器会自动打开：http://localhost:5173
echo   关闭本窗口即可停止服务。
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:5173'"
"%NODE_CMD%" server.js
echo.
echo 服务已停止，按任意键关闭窗口。
pause >nul