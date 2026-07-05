#!/bin/sh

# Exit immediately if a command exits with a non-zero status
set -e

echo "Running Prisma Migrations (migrate deploy)..."
npx prisma migrate deploy

echo "Starting NestJS Application..."
exec node dist/main.js
