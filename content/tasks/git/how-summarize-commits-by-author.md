---
slug: how-summarize-commits-by-author
question: How do I generate a quick summary of commits grouped by author for a changelog or release report?
alsoAsked:
  - count commits per author git
  - git shortlog contributor summary
  - list commits grouped by developer for release notes
  - see top contributors in git repository
  - git commit count leaderboard by author
  - generate changelog grouped by author git
  - summarize git commits between two tags by author
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-shortlog, git-log, git-tag ]
relatedTasks: [ how-tag-release-version, how-compare-two-branches ]
status: draft
---

## Short answer
Run `git shortlog -sn --no-merges` for a ranked commit count per author, or omit `-s` to include each author's commit subjects for a release changelog.

```bash
git shortlog -sn --no-merges
```

## Platforms

### Any shell

#### Steps
1. Generate a ranked leaderboard of non-merge commits per contributor across the current branch:
   ```bash
   git shortlog -sn --no-merges
   ```
   > Prints each author sorted from highest to lowest commit count (for example, `42  Alex Rivera`).

2. Generate a grouped changelog of commit subjects between two release tags:
   ```bash
   git shortlog --no-merges v1.0.0..v1.1.0
   ```
   > Prints each contributor's name and count followed by an indented list of every commit subject they authored in that release range.

3. Include email addresses to spot duplicate author identities:
   ```bash
   git shortlog -sne --no-merges
   ```
   > Displays commit counts alongside both author name and email so you can spot contributors committing under multiple addresses.

#### Variations
- Summarize commits across all branches instead of only `HEAD`: `git shortlog -sn --all --no-merges`
- Limit the summary to the last 30 days: `git shortlog -sn --no-merges --since="30 days ago"`
- Limit the summary to changes inside a specific subdirectory: `git shortlog -sn --no-merges -- apps/web/`
- Group by committer instead of original author (Git 2.26+): `git shortlog -sn --group=committer`

## How it works
`git shortlog` summarizes `git log` output by bucketing commits under each commit's author header. Passing `-s` (`--summary`) suppresses individual commit titles to print counts only, `-n` (`--numbered`) sorts by commit count descending instead of alphabetically, and `--no-merges` excludes merge commits from the tally.

## Common mistakes
- Running `git shortlog` in a non-interactive script or piped input without specifying `HEAD` or a revision range; when standard input is not a terminal, `git shortlog` waits to read `git log` output from stdin and appears to hang, so always pass a ref such as `git shortlog -sn HEAD` in scripts.
- Seeing the same teammate listed twice under different names or emails (e.g., personal vs work email); add a `.mailmap` file in the repository root so `git shortlog` merges aliases automatically.
- Forgetting `--no-merges` in repositories that merge PRs frequently, which inflates commit counts with `Merge pull request #...` entries.

## See also
- [git-shortlog](/command/git-shortlog)
- [git-log](/command/git-log)
- [How do I mark a commit as a release version like v1.0.0 and push the tag?](/how/how-tag-release-version)
