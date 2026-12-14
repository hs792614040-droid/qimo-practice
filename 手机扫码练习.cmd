@echo off
setlocal
chcp 65001 >nul
color 0F
node "%~dp0src\phone.cjs"
if errorlevel 1 pause
