# GitHub Actions CI/CD Guide

This directory contains our automated workflows that run when code is pushed or PRs are created.

## 📋 Workflows

### `ci.yml` - Continuous Integration

Runs automatically on every push to `main` and on all pull requests.

**Jobs that run in parallel:**

1. **Lint & Format Check** - Ensures code style consistency
   - Runs ESLint to catch code quality issues
   - Checks Prettier formatting

2. **TypeScript Type Check** - Catches type errors
   - Runs `tsc --noEmit` on server and mobile packages

3. **Build** - Compiles all packages
   - Uses Turborepo to build everything
   - Uploads build artifacts (can be used for deployment)

4. **Test** - Runs automated tests
   - Spins up a PostgreSQL database in a container
   - Runs Prisma migrations
   - Executes server tests

5. **Security Audit** - Checks for vulnerabilities
   - Runs `pnpm audit` to find security issues
   - Reports results but doesn't fail the build

## 🔧 Key Concepts

### Caching

We cache `pnpm` dependencies using `cache: 'pnpm'` in the Node.js setup step. This makes subsequent runs much faster (minutes → seconds).

### Concurrency

The workflow uses `concurrency` to cancel old runs when new code is pushed. This saves GitHub Actions minutes and gives you faster feedback.

### Service Containers

The `test` job uses a PostgreSQL service container. This is a Docker container that runs alongside your tests, providing a real database for integration tests.

### Artifacts

Build outputs are uploaded as artifacts and kept for 7 days. You can download them from the Actions tab in GitHub.

## 🚀 Viewing Results

1. Go to your repository on GitHub
2. Click the **Actions** tab
3. Click on a workflow run to see detailed logs
4. Each job shows its own logs (expand the steps to see output)

## 🛠️ Customizing

### Change Node.js version

```yaml
- name: Setup Node.js
  uses: actions/setup-node@v4
  with:
    node-version: '22' # Change this
```

### Add more jobs

Copy an existing job block and modify it:

```yaml
my-new-job:
  name: My Custom Job
  runs-on: ubuntu-latest
  steps:
    # Your steps here
```

### Run jobs sequentially (not parallel)

Add a `needs` key:

```yaml
deploy:
  needs: [lint, typecheck, build, test] # Waits for these to finish
  name: Deploy
  runs-on: ubuntu-latest
  steps:
    # Deployment steps
```

### Skip CI for certain commits

Add `[skip ci]` to your commit message:

```bash
git commit -m "docs: update README [skip ci]"
```

## 📊 Status Badges

Add a status badge to your README to show build status:

```markdown
![CI](https://github.com/YOUR-USERNAME/AnAwesomeWave/workflows/CI/badge.svg)
```

Replace `YOUR-USERNAME` with your GitHub username.

## 🔒 Secrets

For deployment or private APIs, you'll need to add secrets:

1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Add name and value
4. Use in workflows: `${{ secrets.SECRET_NAME }}`

Example:

```yaml
- name: Deploy
  run: deploy.sh
  env:
    API_KEY: ${{ secrets.DEPLOY_API_KEY }}
```

## 🐛 Troubleshooting

### Job fails with "command not found"

Make sure you run `pnpm install` before running commands.

### Cache issues

If dependencies seem stale, you can clear the cache:

1. Go to **Actions** → **Caches**
2. Delete the cache
3. Re-run the workflow

### Type check fails but works locally

Your local `node_modules` might be different. Try:

```bash
rm -rf node_modules
pnpm install --frozen-lockfile
```

## 📚 Learn More

- [GitHub Actions docs](https://docs.github.com/en/actions)
- [Workflow syntax reference](https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions)
- [Turborepo CI guide](https://turbo.build/repo/docs/ci)
