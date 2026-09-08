@echo off
echo ===================================================
echo   LAB-DASH AUTO DEPLOYMENT SCRIPT TO SERVER
echo ===================================================
echo.

set SERVER_IP=100.124.89.115
set SERVER_USER=phuserver
set SERVER_PATH=/home/phuserver/Documents/lab-dash-main

echo Target: %SERVER_USER%@%SERVER_IP%:%SERVER_PATH%
echo.

echo [1/3] Building & validating code locally...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Build failed! Please check the logs above.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [2/3] Packaging update archive...
if exist update.tar.gz del update.tar.gz
tar -czf update.tar.gz backend/src backend/index.ts backend/package.json frontend/src docker-compose.yml

echo.
echo [3/3] Uploading update archive to Server via SCP...
echo set WshShell = WScript.CreateObject("WScript.Shell") > auto_scp.vbs
echo WshShell.Run "cmd.exe /c scp update.tar.gz %SERVER_USER%@%SERVER_IP%:%SERVER_PATH%/" >> auto_scp.vbs
echo WScript.Sleep 2500 >> auto_scp.vbs
echo WshShell.SendKeys "1{ENTER}" >> auto_scp.vbs
cscript //nologo auto_scp.vbs
del auto_scp.vbs

echo Please wait a few seconds for transfer to complete...
timeout /t 6 > nul

echo.
echo ===================================================
echo   UPLOAD COMPLETE!
echo.
echo   Next on your Ubuntu server terminal, run:
echo     cd %SERVER_PATH%
echo     tar -xzf update.tar.gz
echo     sudo docker-compose up -d --build
echo.
echo   Dashboard URL: http://%SERVER_IP%:2022
echo ===================================================
pause
