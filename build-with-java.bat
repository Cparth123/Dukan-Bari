@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0apk\build-with-java.ps1" %*
