#!/bin/bash
set -euo pipefail

APP_NAME="learnhub"
APP_DIR="/www/wwwroot/learnhub.beeonline.co.in"

echo "🔁 Starting deployment for $APP_NAME"

cd "$APP_DIR" || { echo "❌ Project folder not found!"; exit 1; }

# Fix for Git ownership warning (just in case)
git config --global --add safe.directory "$APP_DIR" || true

# Next.js 16 requires Node >= 20.9
NODE_MAJOR="$(node -p 'parseInt(process.versions.node)')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "❌ Node $(node -v) is too old — Next.js 16 needs Node 20.9+. Aborting."
  exit 1
fi

# .env must exist on the server (AUTH_SECRET, DATABASE_URL, NEXTAUTH_URL, ...)
if [ ! -f .env ]; then
  echo "❌ No .env found in $APP_DIR — create it from .env.example first. Aborting."
  exit 1
fi

echo "📥 Pulling latest code from Bitbucket..."
git pull origin main

# --include=dev is critical: if the server sets NODE_ENV=production,
# npm would skip devDependencies (typescript, @types/*) and next build fails.
# No --legacy-peer-deps: it skips peer deps (recharts needs react-is) and
# this dependency tree has no conflicts that would require it.
echo "📦 Installing npm packages (including dev deps needed for the build)..."
npm install --include=dev

# Build BEFORE touching pm2. If this fails, set -e aborts the script and the
# currently running old build keeps serving — no downtime, no crashloop.
echo "🏗️ Building Next.js app..."
npm run build

if [ ! -f .next/BUILD_ID ]; then
  echo "❌ Build finished but .next/BUILD_ID is missing — not restarting pm2."
  exit 1
fi

echo "🚀 Restarting PM2 process..."
pm2 delete "$APP_NAME" >/dev/null 2>&1 || true
pm2 start npm --name "$APP_NAME" -- start
pm2 save

echo "✅ Deployment complete — $APP_NAME is serving the new build."
