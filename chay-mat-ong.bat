@echo off
REM Chay web Mat Ong tren may Windows. Bam dup chuot vao file nay.
cd /d "%~dp0server"
if not exist node_modules (
  echo Chua cai dat. Hay chay file cap-nhat-mat-ong.bat truoc.
  pause
  exit /b 1
)
echo Dang mo web Mat Ong... Giu cua so nay mo trong luc hoc. Dong cua so = tat web.
start "" cmd /c "timeout /t 4 >nul & start http://localhost:4000"
npm start
pause
