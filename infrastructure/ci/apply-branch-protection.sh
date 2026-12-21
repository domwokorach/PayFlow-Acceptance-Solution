#!/usr/bin/env bash
# Applies the branch protection described in docs/branch-protection.md to master. Prints the request unless --apply is given.
# Requires the GitHub CLI authenticated as a repository admin. Read the document first: this changes who can push to master.
set -euo pipefail
repo="${REPO:-domwokorach/PayFlow-Acceptance-Solution}"; branch="${BRANCH:-master}"
read -r -d '' body <<JSON || true
{
  "required_status_checks": { "strict": true, "contexts": [
    "backend", "frontend",
    "Backend tests and coverage", "Frontend tests and coverage", "Frontend submodule is pinned to a valid commit",
    "Payment lifecycle (simulator, isolated)",
    "CodeQL (java-kotlin)", "CodeQL (javascript-typescript)", "Secret scanning (gitleaks)",
    "Dependency scan (Maven and npm)", "Container scan (backend)", "Container scan (frontend)"
  ] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0, "dismiss_stale_reviews": true, "require_last_push_approval": false },
  "restrictions": null,
  "required_conversation_resolution": true,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
if [ "${1:-}" != "--apply" ]; then echo "PUT repos/$repo/branches/$branch/protection"; echo "$body"; echo "(dry run: pass --apply to send)"; exit 0; fi
echo "$body" | gh api -X PUT "repos/$repo/branches/$branch/protection" --input -
