@echo off
setlocal
cd /d "%~dp0PDPJuniorBackend"
if not exist .venv\Scripts\python.exe (
  py -3.12 -m venv .venv || goto fail
)
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
.venv\Scripts\python.exe setup_local.py || goto fail
.venv\Scripts\python.exe manage.py migrate || goto fail
.venv\Scripts\python.exe manage.py seed_demo_catalog || goto fail
.venv\Scripts\python.exe manage.py check || goto fail
echo Open http://127.0.0.1:8000/ in your browser.
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
exit /b %errorlevel%
:fail
echo Setup failed. Check the error above. Python 3.12 and internet are required.
pause
exit /b 1
