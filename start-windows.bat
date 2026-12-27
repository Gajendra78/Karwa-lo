@echo off
cd /d "%~dp0"
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)"
if errorlevel 1 (
 echo Install Node.js 24 LTS from https://nodejs.org/ and try again.
 pause
 exit /b 1
)
if not exist node_modules\@libsql\client\package.json (
 call npm ci
 if errorlevel 1 (
  echo Could not install packages. Check the internet connection.
  pause
  exit /b 1
 )
)
echo Open http://127.0.0.1:3000 and keep this window open.
call npm start
pause
