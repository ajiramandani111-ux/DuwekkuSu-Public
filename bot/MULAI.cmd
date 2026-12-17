@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])<24?1:0)"
if errorlevel 1 (
 echo Instal Node.js 24 LTS dari https://nodejs.org/ lalu buka lagi.
 pause
 exit /b 1
)
if not exist .env (
 copy /y .env.example .env >nul
 echo Isi OWNER_WA dengan nomor pribadi, misalnya 628xxxxxxxxxx. Simpan dan tutup Notepad.
 start "" /wait notepad.exe "%CD%\.env"
 pause
)
if not exist node_modules\.siap (
 call npm ci --ignore-scripts --no-fund --no-audit
 if errorlevel 1 goto selesai
 call npm test
 if errorlevel 1 goto selesai
 echo siap>node_modules\.siap
)
node --env-file=.env main.js
:selesai
pause
