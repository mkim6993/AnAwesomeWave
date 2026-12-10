# Leveling Up Your AI Coding with Kiro

A practical guide to Kiro features you're not using yet, with real-world examples from your AnAwesomeWave project.

---

## 1. Workflow Delegation: Your Biggest Unlock

### What It Is

Instead of doing all work in one conversation, Kiro can launch **specialized agents** that work in isolated contexts. Think of it like delegating to a team:

- **Orchestrator (me)**: Talks to you, makes decisions, launches agents
- **Worker agents**: Read code, implement features, review changes

### Why It Matters

Right now, every task fills up our shared conversation context. If I read 50 files to understand your WebSocket setup, those 50 files stay in memory. With workflows:

- Each agent starts fresh (no context bloat)
- Work is tracked in files (progress survives crashes)
- Automatic review loops catch bugs before you see them

### Real-World Example

**Without workflows (current):**

```
You: "Add audio-reactive sync feature"
Me: *reads 20 files to understand architecture*
    *writes implementation across 5 files*
    *runs tests*
    *you review and spot issues*
    *I fix issues*
```

**Problem:** Our conversation is now 10,000 tokens. Next question you ask, I'm still carrying all that code.

**With workflows (better):**

```
You: "Add audio-reactive sync feature"
Me: *launches workflow*
    → Design agent reads codebase, writes technical design
    → You approve design
    → Coder agent implements per design
    → Reviewer agent catches issues, sends back to coder
    → Final result arrives when all reviews pass
Me: "Feature is ready in branch `feature/audio-sync`. Want to test it?"
```

**Result:** Our conversation stays lightweight. You get a reviewed, tested implementation.

### How to Enable

**Option 1: "When asked" (current)**

- You explicitly say "launch a workflow" or "run an agent"
- Pro: You control when delegation happens
- Con: You have to remember to ask

**Option 2: "Large tasks only" ⭐ RECOMMENDED (Phase 1, Step 3)**

- I automatically delegate multi-file features, investigations, complex bugs
- I still do quick fixes, config tweaks, and simple edits myself
- Pro: Best balance of control and automation
- Con: None really — you can override by saying "do this yourself"
- **Career value:** Shows you understand **orchestration over execution** (senior/staff engineer skillset)
- **AI learning:** Core skill for leveraging AI agents effectively

**Option 3: "Delegate all work" (power user)**

- I become pure orchestrator — all code changes go through workflows
- I only do conversation, decision-making, launching agents
- Pro: Maximum context efficiency
- Con: Can feel slower for tiny changes

**To change:** Edit `.kiro/steering/workflow-launch-setting.md` or just tell me "switch to Large tasks only"

### Practical Use Cases for AnAwesomeWave

| Task                                         | Current Approach                       | With Workflows                                                                               |
| -------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------- |
| "Fix the WebSocket reconnection bug"         | I read 10 files, propose fix, you test | `bundled://investigate` → diagnosis report → `wf-coder` fixes it → `wf-code-reviewer` checks |
| "Add zone control feature"                   | I implement 5 files, miss edge case    | `bundled://feature-pipeline` → design doc → plan → implement → review loop catches edge case |
| "Why is party creation so slow?"             | I dig through code, guess at issues    | `bundled://investigate` → agent profiles queries, finds missing index, writes report         |
| "Refactor PartyService into smaller modules" | We iterate back-and-forth              | `agent://wf-coder` with detailed prompt → agent splits it → review confirms no breakage      |

---

## 2. Workflow Recipes: Pre-Built Patterns

### What They Are

Reusable multi-step workflows for common tasks. Like GitHub Actions, but for AI agents.

### Built-In Recipes You Have Available

#### `bundled://investigate`

**What it does:** Read-only investigation. Agent explores code, runs commands, writes findings report.

**When to use:**

- "Why is the mobile app so slow?"
- "Where should I add this feature?"
- "Diagnose this weird WebSocket behavior"

**Example:**

```
You: "Figure out why party joins are failing sometimes"

Me: run_workflow(
  workflowPath: "bundled://investigate",
  inputs: {
    brief: "Diagnose intermittent party join failures. Check server logs,
            WebSocket handshake, database constraints. Start at
            apps/server/src/routes/party/ws.ts",
    report_path: ".agents/tasks/join-failure-diagnosis.md"
  }
)

→ Agent reads code, checks logs, identifies race condition
→ Report saved to .agents/tasks/join-failure-diagnosis.md
→ You read report, decide on fix
```

#### `bundled://feature-pipeline` ⭐ RECOMMENDED (Phase 2, Step 6)

**What it does:** Full feature development pipeline with review loops.

- Design agent writes technical design
- You review design
- Planner creates implementation plan
- Coder implements + tests
- Reviewer checks implementation
- Loop continues until review passes

**When to use:** Complex, multi-file features where you want quality gates.

**Career value:** This is your interview story — "I built feature X using AI-assisted design → implement → review workflow"
**AI learning:** ⭐⭐⭐ Most important pattern to master

**Example:**

```
You: "Add custom effect builder to the operator dashboard"

Me: run_workflow(
  workflowPath: "bundled://feature-pipeline",
  inputs: {
    task: "Add visual timeline editor for custom effects. Users should be
           able to drag/drop effect blocks, set durations, preview. See
           product.md for requirements.",
    workdir: "/Users/minsungkim/Personal/AnAwesomeWave"
  }
)

→ Design agent proposes UI components, state management approach
→ You: "Looks good, but use Zustand instead of Context API"
→ Planner breaks down into 12 implementation steps
→ Coder implements step-by-step
→ Reviewer catches missing type guards, sends back to coder
→ Final implementation passes review
```

#### `bundled://goal`

**What it does:** Iterative agent loop toward a single goal. Keeps working until it self-verifies complete.

**When to use:** Open-ended tasks without predefined steps.

**Example:**

```
You: "Make the mobile app pass all ESLint checks"

Me: run_workflow(
  workflowPath: "bundled://goal",
  inputs: {
    prompt: "Fix all ESLint errors in apps/mobile/. Run 'npx expo lint'
             after each change. Goal: zero errors.",
    max_iterations: 10
  }
)

→ Agent runs lint, sees 47 errors
→ Fixes unused imports, missing deps in useEffect
→ Runs lint again, 12 errors remain
→ Fixes remaining issues
→ Verifies 0 errors, marks goal complete
```

#### `agent://wf-coder`

**What it does:** Single-agent coding session. Reads code, makes changes, runs tests.

**When to use:** Well-specified tasks that don't need design/review loops.

**Example:**

```
You: "Add 'Copy Join Code' button to the operator dashboard"

Me: run_workflow(
  workflowPath: "agent://wf-coder",
  inputs: {
    prompt: "Add 'Copy Join Code' button to operator dashboard.
             Use Expo Clipboard API. Add success toast.
             File: apps/mobile/src/app/(operator)/dashboard.tsx"
  }
)

→ Agent adds button, implements clipboard copy, adds toast
→ Tests in Expo Go
→ Done in one shot (no review needed for simple change)
```

### Creating Custom Recipes ⭐ RECOMMENDED (Phase 3, Step 7)

**Career value:** Shows staff engineer thinking — build systems, not just features
**AI learning:** ⭐⭐ Learn to design workflows, not just use them

You can create workspace-specific workflows for your common patterns:

**Example: `.kiro/workflows/add-api-endpoint.workflow.yaml`**

```yaml
name: Add API Endpoint
description: Add new Fastify endpoint with validation and tests
steps:
  - agent: wf-coder
    prompt: |
      Add {{method}} endpoint to {{route}}.
      - Create Zod schema in packages/shared/src/schemas/
      - Add route in apps/server/src/routes/{{domain}}/
      - Follow structure.md patterns (thin handler, service layer)
      - Add test in apps/server/test/
      - Run tests before finishing
```

**Usage:**

```
You: "Add POST /party/end endpoint"

Me: run_workflow(
  workflowPath: "/Users/minsungkim/Personal/AnAwesomeWave/.kiro/workflows/add-api-endpoint.workflow.yaml",
  inputs: {
    method: "POST",
    route: "/party/end",
    domain: "party"
  }
)
```

---

## 3. Pre-Commit Hooks: Catch Issues Before They Reach Git ⭐ START HERE (Phase 1, Step 1)

**Career value:** Industry standard. Every professional team uses this. Missing it signals junior developer.
**AI learning:** None, but required foundation for professional workflow.

### What They Are

Automated checks that run when you `git commit`. If checks fail, commit is blocked.

### Why You Need This

Your steering files say ESLint and Prettier are "Essential" — but nothing enforces it. Result:

- I fix linter errors in code review
- You manually run `npx expo lint` and forget sometimes
- Code style drifts over time

### Real-World Example

**Without hooks:**

```bash
$ git commit -m "Add party join button"
[main abc123] Add party join button  # Committed with 5 linter errors
```

**You find out later when I review or in CI.**

**With hooks:**

```bash
$ git commit -m "Add party join button"
✓ Running ESLint...
✖ 5 errors found in src/components/PartyButton.tsx
  - Missing dependency in useEffect
  - Unused variable 'oldPartyId'
  ...
✗ Commit blocked. Fix errors and try again.
```

**You fix issues immediately, never reach the repo.**

### How to Set Up

```bash
# Install husky and lint-staged
pnpm add -D husky lint-staged

# Initialize husky
npx husky init

# Create pre-commit hook
echo "npx lint-staged" > .husky/pre-commit
chmod +x .husky/pre-commit
```

**Add to `package.json`:**

```json
{
  "lint-staged": {
    "apps/server/**/*.ts": ["eslint --fix", "prettier --write"],
    "apps/mobile/**/*.{ts,tsx}": ["expo lint --fix", "prettier --write"],
    "packages/shared/**/*.ts": ["eslint --fix", "prettier --write"]
  }
}
```

**What happens now:**

1. You commit code
2. Husky intercepts the commit
3. lint-staged runs ESLint + Prettier on changed files only
4. Auto-fixes what it can
5. Blocks commit if unfixable errors remain

**Pro tip:** Also run `tsc --noEmit` to catch type errors before commit.

---

## 4. Environment Variable Validation: Fail Fast on Misconfiguration (Phase 1, Step 2)

**Career value:** Shows senior engineer thinking — operational safety, "fail fast" mentality.
**AI learning:** None, but prevents wasted debugging time.

### What It Is

Use Zod to validate environment variables at app startup. If required vars are missing or invalid, crash immediately with clear error.

### Why You Need This

**Without validation:**

```typescript
// apps/server/src/app.ts
const dbUrl = process.env.DATABASE_URL; // Could be undefined!
const prisma = new PrismaClient({ datasource: { url: dbUrl } });
// App starts, crashes 30 seconds later when it tries to query DB
```

**Error:** `PrismaClientInitializationError: Invalid database URL`

**With validation:**

```typescript
// apps/server/src/env.ts
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET: z.string().min(32),
});

export const env = envSchema.parse(process.env);

// apps/server/src/app.ts
import { env } from './env.js';
const prisma = new PrismaClient({ datasource: { url: env.DATABASE_URL } });
```

**Error (if DATABASE_URL missing):** App crashes on startup with:

```
ZodError: [
  {
    "code": "invalid_type",
    "expected": "string",
    "received": "undefined",
    "path": ["DATABASE_URL"],
    "message": "Required"
  }
]
```

**Result:** You know immediately what's wrong, not 30 seconds into runtime.

### Real-World Example for AnAwesomeWave

```typescript
// apps/server/src/env.ts
import { z } from 'zod';

const envSchema = z.object({
  // Required
  DATABASE_URL: z.string().url(),

  // Optional with defaults
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  // Production-only requirements
  JWT_SECRET: z
    .string()
    .min(32)
    .optional()
    .refine((val) => process.env.NODE_ENV !== 'production' || !!val, {
      message: 'JWT_SECRET required in production',
    }),

  // Dev-only overrides
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error']).default('info'),
});

export const env = envSchema.parse(process.env);

// Now use everywhere:
// import { env } from './env.js';
// console.log(env.PORT);  // Type-safe, guaranteed to exist
```

### Bonus: Create `.env.example`

```bash
# .env.example (committed to git)
DATABASE_URL=postgresql://user:pass@localhost:5432/anawesomewave
NODE_ENV=development
PORT=3000
JWT_SECRET=your-secret-key-here-min-32-chars
LOG_LEVEL=debug
```

**Why:** New contributors (or future you) know what env vars are needed.

---

## 5. Testing: Stop Manual Verification (Phase 2, Step 4)

**Career value:** Every job asks "do you write tests?" — answer must be yes for senior+ roles.
**AI learning:** ⭐ Watch agents write tests, learn patterns, improve quality over iterations.

### Why You Need This

Right now, every change requires you to manually test. Example:

- I add "Copy Join Code" button
- You open Expo Go, create party, tap button, verify it copies
- Repeat for every change

**With tests:**

- I write test alongside feature
- Test runs on every commit (via pre-commit hook)
- You only manually test when tests pass

### Real-World Examples for AnAwesomeWave

#### Server Test Example

```typescript
// apps/server/test/party.test.ts
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { build } from '../src/app.js';

test('POST /party/create returns party with join code', async () => {
  const app = await build();

  const response = await app.inject({
    method: 'POST',
    url: '/party/create',
    payload: {
      name: 'Test Party',
      organizerId: 'test-user-123',
    },
  });

  assert.equal(response.statusCode, 201);
  const body = JSON.parse(response.body);
  assert.ok(body.joinCode);
  assert.equal(body.name, 'Test Party');

  await app.close();
});

test('POST /party/create rejects invalid name', async () => {
  const app = await build();

  const response = await app.inject({
    method: 'POST',
    url: '/party/create',
    payload: {
      name: '', // Invalid: empty string
      organizerId: 'test-user-123',
    },
  });

  assert.equal(response.statusCode, 400);

  await app.close();
});
```

**Run with:** `pnpm --filter server test`

#### Mobile Test Example

```typescript
// apps/mobile/src/components/__tests__/PartyButton.test.tsx
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import PartyButton from '../PartyButton';

test('shows loading state when creating party', async () => {
  const onPress = jest.fn().mockResolvedValue(undefined);
  const { getByText, queryByText } = render(
    <PartyButton onPress={onPress} title="Create Party" />
  );

  fireEvent.press(getByText('Create Party'));

  expect(queryByText('Creating...')).toBeTruthy();

  await waitFor(() => {
    expect(queryByText('Creating...')).toBeNull();
  });
});

test('calls onPress when tapped', () => {
  const onPress = jest.fn();
  const { getByText } = render(
    <PartyButton onPress={onPress} title="Join" />
  );

  fireEvent.press(getByText('Join'));

  expect(onPress).toHaveBeenCalledTimes(1);
});
```

**Setup:**

```bash
npx expo install jest jest-expo @testing-library/react-native
```

**Run with:** `pnpm --filter mobile test`

### Coverage Targets (from your steering files)

- **Server:** 60% (focus on API endpoints, WebSocket handlers)
- **Mobile:** 40% (focus on critical flows: join party, trigger effects)

**Don't aim for 100%** — that's overkill for a solo project. Test critical paths.

---

## 6. GitHub Actions CI: Automated Checks on Every PR (Phase 2, Step 5)

**Career value:** "CI/CD experience" is on every job description. Shows you think about team workflows.
**AI learning:** ⭐ Let agent configure CI, you learn what good CI looks like.

### What It Is

When you push code or open a PR, GitHub automatically runs tests, linters, type checks.

### Why You Need This

Right now, you rely on remembering to run checks locally. CI makes it automatic:

- Every PR shows ✅ or ❌ before you merge
- Prevents broken code from reaching `main`
- Acts as documentation ("what commands should pass?")

### Real-World Example

**Without CI:**

```
You: Push broken code to main
You: Pull on another machine
You: "Why doesn't this build?"
```

**With CI:**

```
You: Open PR with changes
GitHub: ⏳ Running checks...
  ✅ Lint passed
  ✅ Type check passed
  ❌ Tests failed (1 failing)
You: Fix test, push again
GitHub: ✅ All checks passed
You: Merge confidently
```

### Setup

**`.github/workflows/ci.yml`:**

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  lint-and-test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v2
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm typecheck

      - name: Test
        run: pnpm test

      - name: Build
        run: pnpm build
```

**Add to `package.json` (root):**

```json
{
  "scripts": {
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "build": "turbo run build"
  }
}
```

**What happens:**

1. You push code
2. GitHub starts workflow
3. Installs deps, runs lint/typecheck/test/build
4. Reports pass/fail on PR
5. You see results in ~2-3 minutes

---

## 7. Remote Web Search: Get Current Information

### What It Is

I can search the web and fetch documentation in real-time.

### When to Use

- "What's new in Expo SDK 59?"
- "How do I implement WebRTC in React Native?"
- "What's the best React Native animation library in 2024?"
- "Find the official Prisma docs on connection pooling"

### Example

**You:** "What's the latest best practice for React Native WebSocket reconnection?"

**Me:** Let me search for current recommendations...
_[uses remote_web_search]_

Based on current sources:

- Use `expo-websocket` (not raw WebSocket API) for better mobile support
- Implement exponential backoff (100ms, 200ms, 400ms, ...)
- Add `visibilitychange` listener to reconnect when app comes to foreground
- Reference: [links to docs]

Here's the pattern I recommend for AnAwesomeWave...

---

## 8. Custom Skills & Steering: Teach Kiro Your Patterns (Phase 3, Step 7-8)

**Career value:** Shows you document systems, not just code. Differentiates you in "How do you use AI?" interviews.
**AI learning:** ⭐⭐ Learn to encode domain knowledge, teach agents your patterns.

### What They Are

- **Skills:** Reusable instructions for specific tasks (like functions)
- **Steering:** Always-active rules that modify my behavior

### When to Create Custom Skills

**Example: "Real-Time WebSocket Patterns for AnAwesomeWave"**

You could create `.kiro/steering/websocket-patterns.md`:

```markdown
# WebSocket Patterns

When implementing real-time features:

1. All WebSocket messages must have Zod schemas in packages/shared
2. Use PartyConnectionService for connection tracking
3. Broadcast functions always return success count
4. Add reconnection logic with exponential backoff
5. Test with 100+ simulated connections before shipping

Error handling:

- Client disconnect: clean up from connections Map
- Invalid message: log error, send error message to client, don't crash
- Broadcast failure: continue to other connections, log failed ones
```

**Result:** Every time I work on WebSocket code, I follow these patterns automatically.

### Agent-Specific Steering

Create `.kiro/steering/for-coder.md`:

```markdown
# Instructions for wf-coder agent

When implementing features:

- Always run `pnpm --filter <package> test` before finishing
- Add JSDoc comments to exported functions
- Use `@/` imports in mobile, never relative paths
- Check tech.md and structure.md before making architectural decisions
```

**Result:** Workflow agents follow your project conventions without you repeating them.

---

## Quick Start: Your Recommended Path

Based on your goals (industry best practices, AI proficiency, hirability), follow this sequence:

### Phase 1: Foundation (This Week) ⚡

Establish professional development workflow that every company expects.

**Step 1: Pre-commit hooks** (see Section 3)

- Industry standard, shows professional workflow understanding
- Catch issues before they reach git

**Step 2: Environment validation** (see Section 4)

- Senior engineer thinking: operational safety, fail fast
- Prevents misconfiguration bugs

**Step 3: Switch to "Large tasks only"** (see Section 1)

- Core AI skill: orchestration over execution
- Let agents handle heavy lifting while you stay focused

### Phase 2: Demonstration (This Month) 🔥

Create portfolio evidence of AI proficiency.

**Step 4: Write tests with workflow assistance** (see Section 5)

- Non-negotiable for senior+ roles
- Learn test patterns from agents

**Step 5: Add CI/CD** (see Section 6)

- Shows team-oriented thinking
- Required experience on every job description

**Step 6: Build one complex feature with `bundled://feature-pipeline`** (see Section 2)

- Your interview story: "Here's how I use AI for full-cycle development"
- Master the design → plan → implement → review loop

### Phase 3: Portfolio Polish (Next Month) 💡

Demonstrate systems thinking.

**Step 7: Create custom workflow recipes** (see Section 2)

- Staff engineer mindset: build reusable systems
- Shows you design workflows, not just use them

**Step 8: Document your AI workflow** (see Section 8)

- Add `AI_WORKFLOW.md` explaining your process
- Interview differentiator: articulate your AI usage

---

### Why This Order?

**Front-load professional standards:** Pre-commit hooks, env validation, CI/CD are table stakes in 2024. Missing them = junior developer perception.

**Middle: AI proficiency:** By Phase 2, you can say in interviews:

> "I orchestrate AI agents for feature development. For example, I built audio-reactive sync using a design → implement → review workflow that caught 3 bugs before human review."

**This answer separates you from 95% of candidates.**

**End: Systems thinking:** Creating custom workflows shows staff engineer capability — you design systems, not just use them.

---

### Next Step: Start Phase 1

Tell me: **"Set up pre-commit hooks and env validation"**

I'll handle both (5-10 minutes total), then we'll switch your workflow mode and try a real delegation example.

---

## Summary: What You're Missing

| Feature                 | Current State         | What You're Missing          | Impact                                             |
| ----------------------- | --------------------- | ---------------------------- | -------------------------------------------------- |
| **Workflow delegation** | Manual ("when asked") | Automatic for large tasks    | 🔥 Huge: keeps context clean, enables review loops |
| **Pre-commit hooks**    | None                  | Auto-lint on commit          | 🔥 High: catch issues before they reach me         |
| **Env validation**      | None                  | Zod schema for env vars      | ⚡ Medium: fail fast on misconfiguration           |
| **Testing**             | None written          | Server + mobile tests        | ⚡ Medium: confidence to refactor                  |
| **GitHub Actions CI**   | None                  | Auto-run checks on PR        | ⚡ Medium: prevent broken merges                   |
| **Custom workflows**    | None                  | Recipes for common tasks     | 💡 Nice: faster iterations on repetitive work      |
| **Remote search**       | Available but unused  | Current docs, best practices | 💡 Nice: stay up-to-date                           |

**🔥 = Phase 1 (this week) | ⚡ = Phase 2 (this month) | 💡 = Phase 3 (next month)**

---

## Next Steps

Ready to start? Tell me: **"Set up pre-commit hooks and env validation"**

I'll handle Phase 1 Steps 1-2, then we'll switch to "Large tasks only" mode and try your first workflow delegation.
