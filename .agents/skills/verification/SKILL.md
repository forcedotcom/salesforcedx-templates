---
name: verification
description: Verify code changes before finishing; use after code edits or when reporting test results.
---

# Verification

- Husky pre-commit (`pnpm precommit`): lint, compile, `check:effect`, format staged files.
- Husky pre-push (`pnpm prepush`): build, test, verify bundling.
- Claude hook: only PreToolUse Bash blocks `--no-verify` (`.claude/hooks/block-no-verify.sh`). No edit/stop verification hooks.
- Without hooks (other agents, `--no-verify`): run `pnpm compile`, `pnpm lint`, `pnpm check:effect`, `pnpm test` from repo root.
- Install dependencies in each checkout with `pnpm install`; keep `node_modules` in that checkout.
- Fresh checkout: `pnpm build` populates npm-backed templates needed by tests.
- Single test: `pnpm exec vitest run test/path/to/file.test.ts`.
- Report commands actually run and failures still unresolved.
- Call a failure pre-existing only after reproducing it on the base commit.
