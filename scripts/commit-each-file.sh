#!/usr/bin/env bash
# commit-each-file.sh — commit and push every changed file individually, with human-paced delays.
#
#   bash scripts/commit-each-file.sh --dry-run   # show exactly what would happen (changes nothing)
#   bash scripts/commit-each-file.sh             # asks you to type "yes", then commits + pushes one file at a time
#
# Per file:  git add -- "FILE"  →  git commit -m "Update: FILE_NAME"  →  git push origin HEAD
# Delays:    after the FIRST commit exactly 120 s, after each later one a random 45–150 s (none after the last).
# Safe by design: never force-pushes, never rewrites history, skips secrets / node_modules / build output,
# respects .gitignore, stops at the first failure. See docs/GIT_WORKFLOW.md.
set -uo pipefail

DRY_RUN=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (use --dry-run or --help)" >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }

# ── Preconditions ─────────────────────────────────────────────
command -v git >/dev/null 2>&1 || die "git is not installed."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "Run this inside a git repository."
cd "$(git rev-parse --show-toplevel)" || die "Cannot enter repository root."
git remote get-url origin >/dev/null 2>&1 || die "No 'origin' remote. Add one: git remote add origin <url>"
[ -n "$(git config user.name || true)" ]  || die "git user.name is not set.  Run: git config user.name \"Your Name\""
[ -n "$(git config user.email || true)" ] || die "git user.email is not set. Run: git config user.email \"you@example.com\""
if ! git diff --cached --quiet; then
  die "You already have staged changes. Commit or unstage them first (git restore --staged .) so only one file goes into each commit."
fi

# ── Files that must never be committed by this script ─────────
is_blocked() {
  local p="$1" base="${1##*/}"
  case "$p" in
    node_modules/*|*/node_modules/*|dist/*|*/dist/*|build/*|*/build/*|coverage/*|*/coverage/*|\
    .git/*|*/.git/*|uploads/*|*/uploads/*|pgdata/*|*/pgdata/*) return 0 ;;
  esac
  case "$base" in
    .env|.env.*) [ "$base" = ".env.example" ] && return 1 || return 0 ;;
    *.pem|*.key|*.p12|*.pfx|id_rsa*|id_ed25519*|credentials*|*secret*|*.log|*.tmp|*.temp|*.swp|*~|.DS_Store|Thumbs.db) return 0 ;;
  esac
  return 1
}

# ── Collect candidate files (modified, deleted, untracked; .gitignore respected) ──
FILES=(); SKIPPED=()
while IFS= read -r -d '' f; do
  [ -z "$f" ] && continue
  if is_blocked "$f"; then SKIPPED+=("$f"); else FILES+=("$f"); fi
done < <(git ls-files -m -d -o --exclude-standard -z | sort -zu)

TOTAL=${#FILES[@]}
if [ "$TOTAL" -eq 0 ]; then
  echo "Nothing to commit: the working tree has no eligible changes."
  [ "${#SKIPPED[@]}" -gt 0 ] && echo "(${#SKIPPED[@]} file(s) were skipped as sensitive/generated.)"
  exit 0
fi

BRANCH=$(git symbolic-ref --short HEAD 2>/dev/null || echo "(detached HEAD)")
echo "Repository : $(git rev-parse --show-toplevel)"
echo "Branch     : $BRANCH   →   origin ($(git remote get-url origin))"
echo "Files      : $TOTAL to commit individually; ${#SKIPPED[@]} skipped (secrets, node_modules, build output, temp)"
[ "$DRY_RUN" -eq 1 ] && echo "Mode       : DRY RUN — nothing will be changed"
if [ "${#SKIPPED[@]}" -gt 0 ]; then echo "Skipped:"; printf '  - %s\n' "${SKIPPED[@]}"; fi
echo

next_delay() { # $1 = 1-based index of the commit just made
  if [ "$1" -eq 1 ]; then echo 120; else echo $(( RANDOM % 106 + 45 )); fi   # 45..150 inclusive
}

# ── Dry run ───────────────────────────────────────────────────
if [ "$DRY_RUN" -eq 1 ]; then
  i=0
  for f in "${FILES[@]}"; do
    i=$((i+1)); name="${f##*/}"
    hash=$(git hash-object -- "$f" 2>/dev/null || echo "(deleted)")
    echo "[$i/$TOTAL] would run: git add -- \"$f\""
    echo "          would run: git commit -m \"Update: $name\"    (content hash: ${hash:0:12})"
    echo "          would run: git push origin HEAD"
    if [ "$i" -lt "$TOTAL" ]; then
      if [ "$i" -eq 1 ]; then echo "          would wait: 120 s (fixed first delay)"; else echo "          would wait: random 45–150 s"; fi
    fi
  done
  echo; echo "Dry run complete. No files were staged, committed, pushed or delayed."
  exit 0
fi

# ── Explicit confirmation ─────────────────────────────────────
[ -t 0 ] || die "Interactive confirmation required; run this from a terminal (or use --dry-run)."
echo "This will create $TOTAL commits and push each one to origin. Estimated time: roughly $(( (120 + (TOTAL > 2 ? (TOTAL - 2) * 98 : 0)) / 60 )) minute(s) or more."
printf 'Type "yes" to continue: '
read -r answer
[ "$answer" = "yes" ] || { echo "Cancelled. Nothing was changed."; exit 0; }

trap 'echo; echo "Interrupted. Commits already pushed are safe; re-run later to continue with the remaining files."; exit 130' INT TERM

# ── Real run ──────────────────────────────────────────────────
i=0; DONE=0
for f in "${FILES[@]}"; do
  i=$((i+1)); name="${f##*/}"
  hash=$(git hash-object -- "$f" 2>/dev/null || echo "(deleted)")
  echo "[$i/$TOTAL] $f"
  echo "          content hash: $hash"
  git add -- "$f" || { echo "ERROR: git add failed for: $f" >&2; echo "Stopped. $DONE of $TOTAL files committed." >&2; exit 1; }
  if git diff --cached --quiet; then
    echo "          no effective change, skipping"; continue
  fi
  git commit -m "Update: $name" >/dev/null || { echo "ERROR: git commit failed for: $f" >&2; git restore --staged -- "$f" 2>/dev/null; echo "Stopped. $DONE of $TOTAL files committed." >&2; exit 1; }
  echo "          commit: $(git rev-parse --short HEAD)  \"Update: $name\""
  if ! git push origin HEAD; then
    echo "ERROR: git push failed after committing: $f" >&2
    echo "The commit exists locally. Fix the problem, then run: git push origin HEAD" >&2
    echo "Stopped. $DONE of $TOTAL files pushed." >&2
    exit 1
  fi
  DONE=$((DONE+1))
  if [ "$i" -lt "$TOTAL" ]; then
    d=$(next_delay "$i")
    echo "          waiting $d s before the next file…"
    if [ "$i" -eq 1 ]; then sleep 120; else sleep "$d"; fi
  fi
done

echo
echo "Summary: $DONE of $TOTAL files committed and pushed to origin ($BRANCH). Skipped as sensitive/generated: ${#SKIPPED[@]}."
