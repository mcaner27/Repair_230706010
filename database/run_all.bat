@echo off
REM ==================================================================
REM  TSRTS - runs all SQL scripts in order and saves the outputs.
REM  Usage:  run_all.bat              (server = localhost)
REM          run_all.bat .\SQLEXPRESS (named instance)
REM  Uses Windows authentication (-E). -I = QUOTED_IDENTIFIER ON,
REM  -C = trust server certificate, -b = stop on error,
REM  -f 65001 = read the .sql files as UTF-8 (Turkish characters).
REM ==================================================================
setlocal
cd /d "%~dp0"
set SERVER=%1
if "%SERVER%"=="" set SERVER=localhost
if not exist outputs mkdir outputs

echo [1/5] schema.sql
sqlcmd -S %SERVER% -E -I -C -b -f 65001 -i schema.sql -o outputs\01_schema_log.txt
if errorlevel 1 goto :error

echo [2/5] seed.sql
sqlcmd -S %SERVER% -E -I -C -b -f 65001 -i seed.sql -o outputs\02_seed_log.txt -W -s "|"
if errorlevel 1 goto :error

echo [3/5] queries.sql
sqlcmd -S %SERVER% -E -I -C -b -f 65001 -i queries.sql -o outputs\03_queries_output.txt -W -s "|"
if errorlevel 1 goto :error

echo [4/5] tests\negative_tests.sql
sqlcmd -S %SERVER% -E -I -C -b -f 65001 -i tests\negative_tests.sql -o outputs\04_negative_tests_output.txt -W -s "|"
if errorlevel 1 goto :error

echo [5/5] tests\performance_test.sql
sqlcmd -S %SERVER% -E -I -C -b -f 65001 -i tests\performance_test.sql -o outputs\05_performance_test_output.txt -W -s "|"
if errorlevel 1 goto :error

echo.
echo All scripts completed without errors. Outputs are in the "outputs" folder.
goto :eof

:error
echo.
echo ERROR - see the last log file in the "outputs" folder.
exit /b 1
