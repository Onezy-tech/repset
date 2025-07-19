@echo off
echo Stopping containers...
docker-compose down

echo Removing node_modules (if any)...
if exist node_modules (
  rmdir /s /q node_modules
)

echo Rebuilding containers...
docker-compose build --no-cache

echo Starting containers...
docker-compose up
