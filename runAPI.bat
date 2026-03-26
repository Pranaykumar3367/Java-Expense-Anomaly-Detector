@echo off
echo Compiling API Server...
javac -cp "lib/*" src\ExpenseAPI.java src\ModernExpenseTracker.java src\PDFReportGenerator.java src\ChartPanel.java

if errorlevel 1 (
    echo Compilation failed!
    pause
    exit /b 1
)

echo Running API Server on port 8080...
java -cp "src;lib/*" ExpenseAPI

pause
