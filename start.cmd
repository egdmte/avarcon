@echo off
title Avarcon bridge
cd /d "%~dp0"
start "" http://localhost:4827/
node bridge\server.mjs
pause
