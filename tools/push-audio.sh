#!/bin/sh
# Puts public/audio on the "audio" branch of origin as a single commit, replacing what was there. Leaves the working tree alone.
# The site picks it up the next time it is published: push something to main, or Actions → Publish to GitHub Pages → Run workflow.
set -e
cd "$(dirname "$0")/.."
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/audio-index"
rm -f "$GIT_INDEX_FILE"
git --work-tree=public/audio add -f -A -- . ':(exclude)*.part'
c=$(git commit-tree "$(git write-tree)" -m "Audio")
rm -f "$GIT_INDEX_FILE"
git push --force origin "$c:refs/heads/audio"
