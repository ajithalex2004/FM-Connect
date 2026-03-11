@echo off
echo Testing Backend Route Directly...
curl -X GET http://localhost:8081/aims/incidents -v
echo.
echo.
echo Testing Backend Health...
curl -v http://localhost:8081/health
