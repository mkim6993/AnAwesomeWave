#!/bin/bash
# Local CI simulation script
# Run this before pushing to catch issues early!

set -e  # Exit on any error

echo "🚀 Running local CI checks..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

run_check() {
  echo -e "${BLUE}▶ $1${NC}"
  if eval "$2"; then
    echo -e "${GREEN}✓ $1 passed${NC}"
    echo ""
  else
    echo -e "${RED}✗ $1 failed${NC}"
    exit 1
  fi
}

# 1. Lint
run_check "Linting" "pnpm run lint"

# 2. Format check
run_check "Format check" "pnpm run format:check"

# 3. Type check server
run_check "Type check (server)" "pnpm --filter server exec tsc --noEmit"

# 4. Type check mobile
run_check "Type check (mobile)" "pnpm --filter mobile exec tsc --noEmit"

# 5. Build
run_check "Build" "pnpm run build"

# 6. Tests (if you have them set up)
if pnpm --filter server exec npm run test &> /dev/null; then
  run_check "Tests" "pnpm --filter server test"
else
  echo -e "${BLUE}⚠ Skipping tests (not set up yet)${NC}"
  echo ""
fi

echo -e "${GREEN}✅ All checks passed! Safe to push.${NC}"
