# Phase 0 — Verification Record

Evidence collected on the local development machine during Phase 0. Commands
were run as written; output is quoted, not summarised away. Nothing in `src/`,
`tests/`, `package.json` or `bun.lock` was changed during Phase 0.

## Baseline, before any Phase 0 change

| Item | Value |
| --- | --- |
| `git rev-parse HEAD` | `a4411e3498f308b4f06692a4b60ec72fd2686b53` |
| `git status --porcelain` | empty — working tree clean |
| `git log --oneline` | `a4411e3 Add system-aware assistant shell with a permission-gated action layer` |
| Refs on disk | `.git/refs/heads/main` only; no `packed-refs`; no stash ref |
| Tracked files | 46 |
| Commit count | 1 |
| Remote | none configured |
| Ignored | `.cloud-attachments/`, `.freebuff/`, `electron-install.log`, `install.log`, `node_modules/`, `out/` |

## Checks

### 1. Typecheck — exit 0

```
$ bun run typecheck
$ tsc --noEmit
TYPECHECK_EXIT=0
```

### 2. Unit tests — exit 0

```
$ bun test
bun test v1.4.2 (744846f84)

tests\observe.test.ts:
(pass) observe > healthy readings produce a single all-clear finding [1.54ms]
(pass) observe > a single busy CPU reading is only informational [0.96ms]
(pass) observe > sustained CPU load at the sample threshold warns [0.14ms]
(pass) observe > unreadable CPU is reported as unavailable, never as zero [0.09ms]
(pass) observe > low memory warns and critical memory escalates [0.14ms]
(pass) observe > drive space thresholds apply per volume [0.05ms]
(pass) observe > battery wear and low charge are separate findings [0.99ms]
(pass) observe > missing readings are surfaced as a note instead of being hidden [0.77ms]
(pass) observe > a long startup list is informational [0.12ms]

tests\parse.test.ts:
(pass) parsePowerShellJson > parses a plain object [0.37ms]
(pass) parsePowerShellJson > parses an array [0.09ms]
(pass) parsePowerShellJson > strips a UTF-8 BOM [0.08ms]
(pass) parsePowerShellJson > ignores banner noise before the JSON payload [1.35ms]
(pass) parsePowerShellJson > empty output fails with a readable reason instead of parsing to null [0.04ms]
(pass) parsePowerShellJson > unparseable output fails and quotes the first line [0.17ms]
(pass) json coercion helpers > single CIM results become arrays [0.08ms]
(pass) json coercion helpers > numbers keep null instead of becoming zero [0.39ms]
(pass) json coercion helpers > text and booleans are coerced defensively [0.12ms]

tests\policy.test.ts:
(pass) decidePolicy > read-only actions are allowed without asking [0.16ms]
(pass) decidePolicy > an unknown action is denied [0.03ms]
(pass) decidePolicy > an unrecognised risk level is denied rather than assumed safe [0.03ms]
(pass) decidePolicy > low risk without approval asks for approval [0.02ms]
(pass) decidePolicy > a matching approval allows the action [0.04ms]
(pass) decidePolicy > an approval for another action is denied [0.03ms]
(pass) decidePolicy > an approval issued for a lower risk cannot cover a higher one [0.03ms]
(pass) decidePolicy > expired approvals are denied [0.03ms]
(pass) decidePolicy > approvals from the future are denied [0.02ms]
(pass) decidePolicy > high risk needs the typed confirmation on top of approval [0.05ms]
(pass) decidePolicy > a preference can allow low risk but never high risk [0.04ms]

 29 pass
 0 fail
 62 expect() calls
Ran 29 tests across 3 files. [103.00ms]
TEST_EXIT=0
```

### 3. Production bundle — exit 0

```
$ bun run build
$ electron-vite build
vite v8.4.0 building ssr environment for production...
✓ 17 modules transformed.
out/main/index.js  45.63 kB
✓ built in 225ms
✓ 3 modules transformed.
out/preload/index.js  1.50 kB
✓ built in 23ms
✓ 21 modules transformed.
out/renderer/index.html                   0.65 kB
out/renderer/assets/index-G9E686OA.css    7.07 kB
out/renderer/assets/index-B244WRfy.js   594.61 kB
✓ built in 229ms
BUILD_EXIT=0
```

### 4. Gate 2 — initial push to the private repository, 2026-11-29 — exit 0

Run only after explicit Gate 2 approval. One command, no force, no rewrite, no
other ref:

```
$ git push -u origin main
To https://github.com/lochanyerru/system-augmented-companion.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
PUSH_EXIT=0
```

Verification immediately after the push:

```
$ git rev-parse HEAD
d826fe84f5484111d2c2e5bc4c310b0e0fd5900b

$ git ls-remote origin refs/heads/main
d826fe84f5484111d2c2e5bc4c310b0e0fd5900b	refs/heads/main

$ git ls-remote origin
d826fe84f5484111d2c2e5bc4c310b0e0fd5900b	HEAD
d826fe84f5484111d2c2e5bc4c310b0e0fd5900b	refs/heads/main

$ git branch -r
  origin/main

$ git rev-list --count origin/main
3

$ git ls-tree -r --name-only origin/main | wc -l
59

$ git rev-parse HEAD^{tree}
f6e886b7c28d60113a35b553796eae50c5490b78

$ git diff --stat HEAD origin/main
(no output)   DIFF_EXIT=0

$ git status --short
(no output)

$ git log --oneline origin/main
d826fe8 Record ChatGPT's architecture assessment in the Phase 0 record
56ecfc1 Record Phase 0 assessment and align governance with SAC v0.1
a4411e3 Add system-aware assistant shell with a permission-gated action layer
```

Repository state reported by the GitHub API:

```
$ gh api repos/lochanyerru/system-augmented-companion \
    --jq '{name:.name,private:.private,visibility:.visibility,fork:.fork,default_branch:.default_branch,size:.size}'
{"default_branch":"main","fork":false,"name":"system-augmented-companion",
 "private":true,"size":0,"visibility":"private"}

$ gh api repos/lochanyerru/system-augmented-companion/branches --jq '.[].name'
main
```

| Check | Result |
| --- | --- |
| Local HEAD vs remote `refs/heads/main` | identical — `d826fe8` |
| Remote `HEAD` | same commit; no other ref advertised |
| Local tree vs remote tree | identical — `git diff HEAD origin/main` empty |
| Branches | `main` only, local and via API |
| Commits on the remote | 3 |
| Files in the remote tree | 59 |
| Visibility | `private: true`, `visibility: "private"`, `fork: false` |
| Working tree after the push | clean |

Two caveats recorded rather than smoothed over. The API's `size: 0` is GitHub's
asynchronous size calculation lagging right after repository creation; the
identical commit SHA, the 59-file tree and the empty diff are the evidence that
the push landed. And the push publishes the commit identity
`lochanyerru <lochanyerru@gmail.com>` plus the three commit messages to a private
repository; removing that identity would need the history rewrite D-012 forbids,
so it stands as disclosed.

## What these checks prove — and what they do not

They prove the tree **compiles under `tsc --noEmit`, passes 29 unit tests and
bundles for production**. The tests cover pure functions only (policy decisions,
threshold evaluation, PowerShell JSON parsing).

They do **not** prove runtime behaviour. Phase 0 opened no window, made no IPC
call, attempted no action and started no sampler. Every runtime claim elsewhere
in these documents carries one of three labels:

- **currently reproduced** — executed in this session, command and output quoted;
- **historically observed, not reproduced** — evidence exists from earlier work
  but was not re-run during Phase 0;
- **not yet tested** — no evidence either way. This is the default.

## Dependency state

`bun install` was not run during Phase 0 and no dependency, lockfile entry or
version was modified. The checks used the dependencies already present.

## Spec copy integrity

```
$ sha256sum .cloud-attachments/29766c1e…935514.txt docs/SAC-spec-v0.1.md
29766c1ecb9156ffef05ab2d6cbe59fa48336285450bd374e59234a619935514  .cloud-attachments/…txt
29766c1ecb9156ffef05ab2d6cbe59fa48336285450bd374e59234a619935514  docs/SAC-spec-v0.1.md
$ cmp <source> docs/SAC-spec-v0.1.md
CMP_IDENTICAL
```

24,197 bytes, identical content. The spec is copied verbatim; no reformatting,
no added header, so any future diff against the original is meaningful.
