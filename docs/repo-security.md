# How this repo is protected

Every change goes through a pull request, and these checks run on each one. GitHub blocks direct pushes, force-pushes and deletion of `main`, and blocks a merge until the required checks pass.

| Check | What it catches |
| --- | --- |
| `secrets` | gitleaks over the full history and the working tree |
| `lint` | shellcheck, shfmt, JSON validation, yamllint, actionlint, zizmor (workflow security), markdownlint |
| ESLint (in `lint`) | `src/js` stays ES5 so it runs on the TV (Chromium 56), no `eval`, no raw HTML injection |
| allowlist match (in `lint`) | the hosts in `src/config.xml` and the Content-Security-Policy in `src/index.html` are the same |
| `claude-review` | Claude reads each pull request and comments on bugs, security problems and outdated docs (optional, off without a token) |
| `main-came-from-pr` | runs on `main` only; goes red (and GitHub emails you) if a commit was pushed without a pull request |

Run the linters yourself, and fix shell formatting:

```sh
brew install shellcheck shfmt actionlint yamllint zizmor markdownlint-cli2
bash .github/scripts/lint.sh
shfmt -i 2 -ci -w path/to/script.sh
```

## Supply chain

- Every action is pinned to a full commit SHA. Tools are pinned by version in `.github/scripts/install-tools.sh`, and gitleaks, shellcheck, shfmt and actionlint are also checked against a SHA-256.
- yamllint, zizmor and markdownlint-cli2 come from PyPI and npm, and their own dependencies are not pinned. They run in the `lint` job, which can only read the code and has no secrets.
- Workflows start with no permissions, and each job adds only what it needs.
- Actions and tools are updated by hand.

## GitHub settings turned on

- Only GitHub's own actions, the Claude action and the Bun setup it uses may run, and every action must be pinned to a full commit SHA.
- Squash merge only, which keeps `main` linear. Branches are deleted after merging.

## The Claude reviewer (optional)

`claude-review.yml` is off until you give it a token: without one, the job skips with a warning. It can read code and comment, not push or merge, and it skips drafts and Dependabot. Reviews count toward the limits of the Claude plan behind the token.

To turn it on in your own copy of this repo:

1. Run `claude setup-token` in a terminal and approve it in the browser.
2. Save the token in your password manager.
3. Run `gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo your-username/quiethome` and paste the token at the prompt.

`package.json` only holds lint tools. `build.sh` packages `src/` alone, so nothing from npm reaches the TV.
