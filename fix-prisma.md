# Fix Prisma Client Binary Target Issue

## Problem
The Prisma Client was generated for the wrong platform (debian-openssl-1.1.x) but your Docker container uses Alpine Linux (linux-musl-openssl-3.0.x).

## Solution
Your schema.prisma already has the correct binaryTargets configuration. You just need to rebuild the Docker container.

## Steps to Fix

### Option 1: Rebuild the container (Recommended)
```bash
docker-compose down
docker-compose build --no-cache web
docker-compose up
```

### Option 2: Quick rebuild without cache clear
```bash
docker-compose up --build
```

### Option 3: Regenerate Prisma inside running container
```bash
docker-compose exec web npx prisma generate
docker-compose restart web
```

## Verification
After rebuilding, the Clerk webhook should work without errors. Check the logs:
```bash
docker-compose logs -f web
```

You should no longer see the "Prisma Client could not locate the Query Engine" error.
