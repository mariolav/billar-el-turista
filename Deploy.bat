@echo off
setlocal

if "%~1"=="" (
    set "MSG=Update"
) else (
    set "MSG=%~1"
)

if "%~2"=="" (
    powershell -ExecutionPolicy Bypass -File "%~dp0deploy.ps1" -Message "%MSG%"
) else (
    powershell -ExecutionPolicy Bypass -File "%~dp0deploy.ps1" -Message "%MSG%" -Version "%~2"
)

endlocal