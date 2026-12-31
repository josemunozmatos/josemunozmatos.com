#!/usr/bin/env bash
# Put what sync-notion.mjs wrote on the site: a pull request that merges itself
# once the Checks workflow passes. Only .github/workflows/sync-notion.yml runs this.
#
# AUTO=true needs SYNC_PR_TOKEN: GitHub doesn't start checks for pull requests
# opened with a workflow's own token. Without it the pull request waits for José.
set -euo pipefail

: "${COLLECTION:?}" "${BRANCH:?}" "${REPORT:?}" "${HIDDEN:?}" "${AUTO:?}" "${GH_TOKEN:?}" "${CHECKS_TOKEN:?}" "${GITHUB_REPOSITORY:?}"
MAX_HIDDEN=5
WAIT_SECONDS="${WAIT_SECONDS:-15}"

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git switch -C "$BRANCH"
git add "src/content/$COLLECTION"
git commit -m "content: sync $COLLECTION from Notion"
git push --force "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY.git" "$BRANCH"

body=$(mktemp)
{
  echo "New and changed $COLLECTION entries ticked in Notion."
  echo
  if [ "$AUTO" = true ]; then
    echo 'This merges by itself when the checks pass.'
  else
    echo 'First press **Approve workflows to run** below, so the checks can start. Merge when they are green.'
  fi
  echo
  cat "$REPORT"
  echo
  echo 'To take one off the site, untick it in Notion. Edits made on this branch are replaced by the next sync.'
} > "$body"

number=$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty')
if [ -n "$number" ]; then
  gh pr edit "$number" --body-file "$body"
else
  gh pr create --head "$BRANCH" --base main --label content \
    --title "content: sync $COLLECTION from Notion" --body-file "$body"
  number=$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number')
fi

[ "$AUTO" = true ] || exit 0

# Many entries disappearing at once is more likely a mistake than a choice.
if [ "$HIDDEN" -gt "$MAX_HIDDEN" ]; then
  echo "::error::This would hide $HIDDEN entries at once, so pull request #$number waits for José."
  exit 1
fi

# Wait up to 15 minutes for the required check on one commit.
checks_pass() {
  local result
  for _ in $(seq 60); do
    result=$(GH_TOKEN="$CHECKS_TOKEN" gh api \
      "repos/$GITHUB_REPOSITORY/commits/$1/check-runs?check_name=Build%20and%20check" \
      --jq '.check_runs[0].conclusion // empty')
    case "$result" in
      success) return 0 ;;
      '') sleep "$WAIT_SECONDS" ;;
      *) return 1 ;;
    esac
  done
  return 1
}

# main only takes branches that are up to date, so if something else was merged
# in the meantime, update the branch and check again.
sha=$(git rev-parse HEAD)
for _ in 1 2 3; do
  if ! checks_pass "$sha"; then
    echo "::error::The checks didn't pass, so pull request #$number wasn't merged."
    exit 1
  fi
  if gh pr merge "$number" --squash --match-head-commit "$sha"; then exit 0; fi
  gh pr update-branch "$number"
  sleep "$WAIT_SECONDS"
  sha=$(gh pr view "$number" --json headRefOid --jq .headRefOid)
done
echo "::error::Pull request #$number passed its checks but couldn't be merged."
exit 1
