# Getting Started with CI/CD

Quick reference for your new CI/CD setup.

## ✅ What's Been Set Up

1. **CI Workflow** (`.github/workflows/ci.yml`)
   - Runs on every push and PR
   - Checks: lint, format, type check, build, test, security

2. **Dependabot** (`.github/dependabot.yml`)
   - Automatically creates PRs for dependency updates
   - Runs weekly on Mondays

3. **PR Template** (`.github/pull_request_template.md`)
   - Provides structure for your pull requests

4. **Local CI Script** (`scripts/ci-local.sh`)
   - Run the same checks as CI before pushing

## 🚀 Quick Commands

```bash
# Run all CI checks locally (before pushing)
pnpm run ci:local

# Fix linting and formatting issues
pnpm run lint:fix
pnpm run format

# Type check
pnpm --filter server exec tsc --noEmit
pnpm --filter mobile exec tsc --noEmit

# Build everything
pnpm run build

# Run tests
pnpm --filter server test
```

## 📖 First Time Using CI?

1. **Read this first:** `docs/CI_CD_GUIDE.md` - Comprehensive guide for beginners
2. **Quick reference:** `.github/workflows/README.md` - Technical details
3. **Practice:** Make a small change, create a PR, watch CI run

## 🔍 Viewing CI Results

1. Push your code to GitHub
2. Go to **Actions** tab in your repo
3. Click on the latest workflow run
4. Expand jobs/steps to see detailed logs

## ⚠️ Before Merging a PR

Make sure these all pass:

- ✅ All CI checks green
- ✅ Code reviewed (if working with a team)
- ✅ Tests added for new features
- ✅ Documentation updated if needed

## 🛠️ Troubleshooting

**CI fails but works locally?**

```bash
# Clean install with exact versions from lockfile
rm -rf node_modules
pnpm install --frozen-lockfile
pnpm run ci:local
```

**Need to skip CI for a commit?**

```bash
git commit -m "docs: update README [skip ci]"
```

**Need help?**

- Check `docs/CI_CD_GUIDE.md` for detailed troubleshooting
- Read the workflow logs in the Actions tab
- Google the error message + "github actions"

## 🎯 Next Steps

### Enable Branch Protection (Recommended)

Prevent merging broken code:

1. Go to **Settings** → **Branches**
2. Add rule for `main` branch
3. Check: **Require status checks to pass**
4. Select: All CI jobs
5. Check: **Require branches to be up to date**

Now PRs must pass CI before merging!

### Add Status Badge to README

Show off your CI setup:

```markdown
![CI](https://github.com/YOUR-USERNAME/AnAwesomeWave/workflows/CI/badge.svg)
```

Replace `YOUR-USERNAME` with your GitHub username.

### Set Up Deployment (Later)

When ready to deploy:

1. Create a new workflow: `.github/workflows/deploy.yml`
2. Use `needs: [lint, typecheck, build, test]` to run after CI
3. Add deployment secrets to GitHub Secrets
4. See `docs/CI_CD_GUIDE.md` for examples

## 📚 Learning Path

1. **Week 1:** Understand what each job does
2. **Week 2:** Fix issues caught by CI
3. **Week 3:** Customize the workflow for your needs
4. **Week 4:** Set up deployment automation

## 💡 Pro Tips

- Run `pnpm run ci:local` before every push
- Read CI logs when things fail (they're very detailed)
- Use `[skip ci]` in commit messages for docs-only changes
- Keep workflows fast (under 5 minutes)
- Add more tests as you find bugs

---

**Happy coding! 🎉**
