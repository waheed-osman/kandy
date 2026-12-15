@echo off
chcp 65001 > nul
title سويت كراش - Sweet Crush
cd /d "%~dp0"
if not exist "node_modules" (
  echo جاري تثبيت الملفات المطلوبة لأول مرة...
  call npm install --legacy-peer-deps
)
echo جاري تشغيل لعبة سويت كراش...
start "" http://localhost:3000
call npm run dev
