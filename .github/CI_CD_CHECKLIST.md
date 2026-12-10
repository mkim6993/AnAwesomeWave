# CI/CD Setup Checklist

Track your progress learning and implementing CI/CD.

## ✅ Setup (Do First)

- [ ] **Push these files to GitHub**

  ```bash
  git add .github/ docs/CI_CD_GUIDE.md scripts/ci-local.sh
  git commit -m "ci: add GitHub Actions CI/CD pipeline"
  git push
  ```

- [ ] **Watch your first CI run**
  - Go to GitHub → Actions tab
  - Click on the workflow run
  - Expand each job and read the logs
  - Goal: Understand what each step does

- [ ] **Run CI locally**
  ```bash
  pnpm run ci:local
  ```
  - If it fails, fix the issues
  - If it passes, you're ready to push!

## 📚 Learning (Week 1)

- [ ] **Read the documentation**
  - [ ] `docs/CI_CD_SETUP_SUMMARY.md` (start here)
  - [ ] `docs/CI_CD_GUIDE.md` (comprehensive guide)
  - [ ] `.github/workflows/README.md` (technical details)

- [ ] **Understand each job**
  - [ ] Lint & Format Check - What does it do?
  - [ ] TypeCheck - Why is this separate from build?
  - [ ] Build - What gets built?
  - [ ] Test - What tests run?
  - [ ] Security Audit - What does it check?

- [ ] **Practice reading CI logs**
  - Make a small change (add a comment)
  - Push and watch CI run
  - Read every log line (even if it passes)

## 🔧 Configuration (Week 2)

- [ ] **Enable branch protection**
  1. Settings → Branches → Add rule
  2. Branch name: `main`
  3. ✅ Require status checks to pass
  4. Select all CI jobs
  5. ✅ Require branches to be up to date
  6. Save

  _Now PRs must pass CI before merging!_

- [ ] **Add status badge to README**

  ```markdown
  ![CI](https://github.com/YOUR-USERNAME/AnAwesomeWave/workflows/CI/badge.svg)
  ```

- [ ] **Configure Dependabot notifications**
  - Settings → Notifications → Dependabot alerts
  - Choose your notification preferences

- [ ] **Add your GitHub username to Dependabot config**
  - Edit `.github/dependabot.yml`
  - Uncomment and update the `reviewers` section

## 🎯 Daily Workflow (Ongoing)

- [ ] **Before every push**

  ```bash
  pnpm run ci:local
  ```

- [ ] **When creating a PR**
  - Use the PR template (auto-populated)
  - Wait for CI to pass
  - Review the changes yourself first

- [ ] **When CI fails**
  1. Read the error message in GitHub
  2. Reproduce locally (`pnpm run ci:local`)
  3. Fix the issue
  4. Test locally again
  5. Push

## 🧪 Testing Improvements (Month 1)

- [ ] **Add more server tests**
  - Current: Minimal tests
  - Goal: 60% coverage
  - Focus: Critical endpoints (create party, join party)

- [ ] **Add mobile tests**

  ```bash
  cd apps/mobile
  npx expo install jest jest-expo @testing-library/react-native
  ```
  - Test: Critical user flows

- [ ] **Add test coverage reporting**
  - Set up coverage thresholds
  - Upload coverage to GitHub

## 🐛 Code Quality (Month 1)

- [ ] **Fix ESLint warnings**
  - Current: 12 warnings (mostly console.log)
  - Replace `console.log` with proper logging
  - Fix React hooks dependencies

- [ ] **Fix formatting issues**

  ```bash
  pnpm run format
  ```

- [ ] **Review and approve Dependabot PRs**
  - Check weekly for updates
  - Merge if CI passes

## 🚀 Advanced Features (Month 2+)

- [ ] **Add code coverage threshold**

  ```yaml
  - name: Check coverage
    run: |
      pnpm test --coverage
      # Fail if coverage < 60%
  ```

- [ ] **Add preview deployments**
  - Deploy every PR to a unique URL
  - Comment the URL on the PR

- [ ] **Set up deployment workflow (CD)**
  - Create `.github/workflows/deploy.yml`
  - Deploy on merge to main
  - Add production secrets

- [ ] **Add E2E tests**
  - Install Playwright or Cypress
  - Test critical user flows end-to-end

- [ ] **Optimize workflow speed**
  - Current: ~2-3 minutes
  - Goal: <2 minutes
  - Strategies: Better caching, parallel tests

- [ ] **Add workflow status notifications**
  - Slack/Discord notification on failure
  - Email digest of Dependabot PRs

## 🎓 Mastery Goals

- [ ] **Customize a workflow**
  - Add a new job
  - Modify an existing job
  - Understand YAML syntax

- [ ] **Debug a complex CI failure**
  - Service container issue
  - Cache invalidation problem
  - Flaky test

- [ ] **Share knowledge**
  - Document a CI/CD pattern you discovered
  - Help a team member with CI issues

## 📊 Success Metrics

Track these over time (mental notes, no tools needed):

- **Build reliability:** % of builds that pass on first try
  - Start: ?%
  - Goal: >90%

- **Build speed:** Time from push to result
  - Start: ~2-3 minutes
  - Goal: <2 minutes

- **Bugs caught:** Issues found by CI before merge
  - Track: Mental note when CI catches a bug
  - Celebrate: "CI saved me from merging broken code!"

- **Developer confidence:** How confident are you to merge?
  - Before CI: ⭐⭐⭐ (uncertain)
  - With CI: ⭐⭐⭐⭐⭐ (confident tests passed)

## 🎉 Milestones

- [ ] **First successful CI run** 🎊
- [ ] **First time CI catches a bug** 🐛
- [ ] **First Dependabot PR merged** 🤖
- [ ] **First deployment via CI/CD** 🚀
- [ ] **One month with no broken builds on main** 💪
- [ ] **Helped someone else with CI** 🤝

---

## 💡 Pro Tips

### Time Savers

- Always run `pnpm run ci:local` before pushing
- Use `[skip ci]` for docs-only commits
- Review Dependabot PRs on Monday mornings (batch processing)

### Learning Accelerators

- Read CI logs even when builds pass
- Experiment in a branch (break things intentionally)
- Keep this checklist updated with new learnings

### Avoid These Mistakes

- ❌ Ignoring CI failures ("I'll fix it later")
- ❌ Merging PRs before CI finishes
- ❌ Disabling checks when they're annoying (fix the root cause)

---

## 📅 Suggested Timeline

**Week 1:** Setup + Learning

- Complete "Setup" section
- Read all documentation
- Watch 3-5 CI runs

**Week 2:** Configuration + Practice

- Enable branch protection
- Run `ci:local` before every push
- Fix ESLint warnings

**Week 3:** Testing Improvements

- Add server tests (60% coverage)
- Add mobile tests for critical flows

**Week 4:** Advanced Features

- Experiment with customizations
- Plan deployment workflow

**Month 2+:** Mastery

- Optimize for speed
- Add E2E tests
- Full CD pipeline

---

**Update this checklist as you go! Make it your own.** ✨
