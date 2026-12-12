@echo off
setlocal
cd /d "%~dp0"
cd Backend
node --input-type=module -e "import './src/app.js'" >nul 2>&1
if errorlevel 1 (
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 goto failed
)
call npm.cmd run migrate
if errorlevel 1 goto failed
call npm.cmd run seed
if errorlevel 1 goto failed
call :apiReady
if errorlevel 1 (
  start "UniPrint API" /min node server.js
  call :waitFor apiReady
  if errorlevel 1 goto failed
)

cd ..\Frontend
call :uiReady
if errorlevel 1 (
  if not exist node_modules\vite\bin\vite.js (
    call npm.cmd ci
    if errorlevel 1 goto failed
  )
  start "UniPrint Frontend" /min node node_modules\vite\bin\vite.js --host localhost --port 5173 --strictPort
  call :waitFor uiReady
  if errorlevel 1 goto failed
)
start "" "http://localhost:5173"
exit /b 0

:apiReady
node -e "fetch('http://localhost:4000/api/health',{signal:AbortSignal.timeout(2000)}).then(async r=>process.exit(r.ok && (await r.json()).status==='ok'?0:1)).catch(()=>process.exit(1))"
exit /b %errorlevel%

:uiReady
node -e "fetch('http://localhost:5173',{signal:AbortSignal.timeout(2000)}).then(async r=>process.exit(r.ok && (await r.text()).includes('UniPrint')?0:1)).catch(()=>process.exit(1))"
exit /b %errorlevel%

:waitFor
for /l %%i in (1,1,15) do (
  call :%1
  if not errorlevel 1 exit /b 0
  timeout /t 1 /nobreak >nul
)
exit /b 1

:failed
echo UniPrint startup stopped. See the error above.
pause
exit /b 1
