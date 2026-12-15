# Contributing to Soroban Clear-Sign Kit

We welcome contributions from the Stellar and Soroban developer community!

## Setup Commands

`@clearsign/react` depends on the sibling `@clearsign/core` engine (`SCSK-Backend`). Use the automated setup script from a clean clone:

```bash
node scripts/setup.mjs
```

This clones and builds `../SCSK-Backend`, installs workspace dependencies (with an automatic Windows hoisted fallback if symlinks are restricted), and builds `@clearsign/react`.

## Running Tests & Verification

```bash
# Unit, integration, SSR, accessibility, and property/fuzz tests
pnpm test

# Unit tests with v8 coverage thresholds
pnpm run test:coverage

# Live Soroban Testnet RPC integration suite (requires network access, no funded keys needed)
pnpm run test:testnet

# Vue 3 companion package checks
pnpm --filter @clearsign/vue typecheck
pnpm --filter @clearsign/vue build
pnpm --filter @clearsign/vue test

# Packaging, bundle size, and visual checks
pnpm run lint
pnpm run format:check
pnpm run typecheck
pnpm run check:package
pnpm run check:size
pnpm run test:e2e
```

## Commit Convention

Please follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Keep commits small and logical.

## Pull Request Checklist

When submitting a PR, please ensure:

- [ ] Tests are added for any new functionality or bug fixes.
- [ ] `pnpm run lint`, `pnpm run format:check`, `pnpm run typecheck`, and `pnpm test` pass.
- [ ] Documentation is updated if public props, hooks, tokens, or behavior changed.
- [ ] Screenshots or a short recording are attached for UI changes.

## Claiming an Issue

If you want to work on an open issue, leave a comment asking to be assigned and wait for a maintainer to confirm so effort is not duplicated.
