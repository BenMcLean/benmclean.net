@echo off
rem Previews the site in your browser and rebuilds it as you save.
rem Works offline once the dependencies are installed. Press Ctrl+C to stop.
setlocal
cd /d "%~dp0"

if not exist "node_modules\.bin\eleventy.cmd" (
	echo Installing dependencies. This needs an internet connection the first time.
	call npm ci
	if errorlevel 1 goto failed
)

rem Tells eleventy.config.js to open the browser when the server is ready
set OPEN_BROWSER=1
call npm start
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo The preview failed. See the messages above.
pause
exit /b 1
