@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo  KHU Physics Planner - Deploy to Firebase
echo  Version 5.0.1  (project: khu-physics-planner-7a9c9)
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js is not installed on this computer.
  echo     Step 1: Go to  https://nodejs.org
  echo     Step 2: Download and install the LTS version.
  echo     Step 3: Run this file again.
  echo.
  pause
  exit /b 1
)
echo [1/4] Node.js found.
echo.

where firebase >nul 2>nul
if errorlevel 1 (
  echo [2/4] Installing Firebase tools ... please wait 1-2 minutes
  call npm install -g firebase-tools
) else (
  echo [2/4] Firebase tools already installed.
)
echo.

echo [3/4] Login: a browser window will open.
echo       Sign in with the SAME Google account that owns your Firebase project.
call firebase login
if errorlevel 1 (
  echo [X] Login failed. Please run this file again.
  echo.
  pause
  exit /b 1
)
echo.

echo [4/4] Deploying ... please wait
call firebase deploy --only hosting
if errorlevel 1 (
  echo [X] Deploy failed.
  echo     Try running this command, then run this file again:
  echo     firebase use khu-physics-planner-7a9c9
  echo.
  pause
  exit /b 1
)
echo.
echo ============================================
echo  DONE! Your site has been updated.
echo  https://khu-physics-planner-7a9c9.web.app
echo ============================================
echo  TIP: Open the site and press Ctrl + F5 to refresh.
echo.
pause
