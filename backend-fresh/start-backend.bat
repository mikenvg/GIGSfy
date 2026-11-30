@echo off
REM Arranca la API en http://<IP-del-PC>:8000 con el PHP de Laragon.
REM Antes: abre Laragon y pulsa "Start All" (MySQL tiene que estar arrancado).
REM Si cambia la IP del PC, actualiza APP_URL en .env y EXPO_PUBLIC_API_HOST en frontend\.env
cd /d "%~dp0"
"C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe" artisan config:clear
"C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe" -S 0.0.0.0:8000 -t public server-dev.php
