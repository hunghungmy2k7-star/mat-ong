@echo off
REM Cai dat lan dau / cap nhat ban moi tu GitHub. Bam dup chuot vao file nay.
cd /d "%~dp0"
echo [1/4] Lay ban moi tu GitHub...
git checkout -- .
git pull
echo [2/4] Cai thu vien giao dien...
cd client
call npm install || goto loi
echo [3/4] Build giao dien...
call npm run build || goto loi
echo [4/4] Cai thu vien may chu...
cd ..\server
call npm install || goto loi
echo.
echo XONG! Bam dup vao chay-mat-ong.bat de mo web.
pause
exit /b 0
:loi
echo.
echo CO LOI. Chup man hinh cua so nay gui lai de duoc huong dan.
pause
exit /b 1
