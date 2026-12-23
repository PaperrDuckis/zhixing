#!/bin/sh
# Puts public/audio on the "audio" branch of origin as a single commit, replacing what was there. Leaves the working tree alone.
set -e
cd "$(dirname "$0")/.."
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/audio-index"
rm -f "$GIT_INDEX_FILE"
git --work-tree=public/audio add -f -A .
c=$(git commit-tree "$(git write-tree)" -m "Audio")
rm -f "$GIT_INDEX_FILE"
git push --force origin "$c:refs/heads/audio"
