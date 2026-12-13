#!/usr/bin/env bash
# KHU Physics Planner - Deploy to Firebase (macOS / Linux)
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[X] Node.js is not installed. Install the LTS version from https://nodejs.org and run again."
  exit 1
fi
echo "[1/4] Node.js found."

if ! command -v firebase >/dev/null 2>&1; then
  echo "[2/4] Installing Firebase tools ..."
  npm install -g firebase-tools || { echo "[X] Install failed."; exit 1; }
else
  echo "[2/4] Firebase tools already installed."
fi

echo "[3/4] Login (browser will open):"
firebase login

echo "[4/4] Deploying ..."
firebase deploy --only hosting

echo "DONE! Site updated: https://khu-physics-planner-7a9c9.web.app"
