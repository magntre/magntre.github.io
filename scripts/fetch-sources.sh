#!/bin/sh
# Checks out the pages folder of every source in sources.json, shallow and
# sparse, into .sources/<repo>, and records the commit next to each checkout.
# Public repositories only: no credentials are used.
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

rm -rf .sources
mkdir .sources
./dev npm run plan --silent

tab=$(printf '\t')
while IFS="$tab" read -r repo folder name; do
  [ -n "$repo" ] || continue
  if [ -d ".sources/$name/.git" ]; then
    git -C ".sources/$name" sparse-checkout add "$folder"
  else
    GIT_TERMINAL_PROMPT=0 git clone --quiet --depth 1 --filter=blob:none --sparse "https://github.com/$repo.git" ".sources/$name"
    git -C ".sources/$name" sparse-checkout set "$folder"
  fi
  git -C ".sources/$name" rev-parse HEAD > ".sources/$name.commit"
  git -C ".sources/$name" ls-tree -r -t --name-only HEAD > ".sources/$name.files"
done < .sources/plan.tsv
