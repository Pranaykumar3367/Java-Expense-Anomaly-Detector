@echo off
echo Cleaning...
if exist bin rmdir /s /q bin
mkdir bin

echo Compiling...
javac -d bin -cp "lib/*" src\ModernExpenseTracker.java src\ChartPanel.java src\PDFReportGenerator.java src\KMeansClusterer.java src\ClusterVisualizationPanel.java

if errorlevel 1 (
    echo Compilation failed!
    pause
    exit /b 1
)

echo Running...
java -cp "bin;lib/*" ModernExpenseTracker

pause
