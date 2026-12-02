# Git Workflow

## Branching
Work on feature branches (`feature/<topic>`) and merge to `main` through pull requests. Never commit `.env` or real credentials (`.gitignore` blocks them).

## Commit messages
Professional, capitalised, no conventional-commit prefixes (`feat:`, `fix:`, `chore:` …). The per-file script uses `Update: <file name>`. For hand-written commits use a short imperative sentence, e.g. `Add appointment status validation`.

## One commit per file — `scripts/commit-each-file.sh`
```bash
git remote add origin <your-repo-url>        # once
git config user.name "Your Name"; git config user.email "you@example.com"
bash scripts/commit-each-file.sh --dry-run   # preview; changes nothing
bash scripts/commit-each-file.sh             # type "yes" to confirm
```
Behaviour:
- Candidates = modified, deleted and untracked files, respecting `.gitignore`; skips `.env*` (except `.env.example`), keys/certificates, `node_modules`, `dist`/`build`, uploads, logs and temp files, and lists what it skipped.
- For each file, in order: `git add -- "FILE"` → `git commit -m "Update: FILE_NAME"` → `git push origin HEAD`. Prints the file, its content hash, the commit id and the wait time.
- Delay: **120 s after the first commit** (exactly), then a **random 45–150 s** after each following commit (none after the last). The first delay is interpreted as the pause between commit 1 and commit 2.
- Requires a remote `origin`, `user.name` and `user.email`; refuses to start if other changes are already staged; requires typing `yes` in a terminal; handles spaces in paths; stops at the first failure and says how many files were done; exits cleanly when there is nothing to commit; works in Linux, macOS, Git Bash and WSL.
- Never force-pushes, rewrites history, or fabricates changes. It is **never run automatically**.
Ctrl-C stops safely; already-pushed commits remain.

`scripts/commit-all-files.sh` is an alternative that lists every file of the project with an explicit `git add "<file>"`, `git commit -m "<message>"` and `git push` command (no folder-wide adds, no delays); run it from the project root after `git init` and adding a remote.

## Tested
The script was exercised in a scratch repository (dry-run, no-TTY refusal, real run with the delay stubbed, spaces in paths, secrets/`node_modules` skipped, nothing-to-commit exit). See IMPLEMENTATION_STATUS.

Note: with ~150 files the full run takes several hours (about 100 s per file on average). Run it in `tmux`/`screen` or a terminal you can leave open.
