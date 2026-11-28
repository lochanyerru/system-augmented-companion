# Design — Telemetry

How the assistant turns Windows state into numbers on screen, and what it does
when a number cannot be read.

## Pipeline

```
sources.ts ──► ps.ts ──► parse.ts ──► observe.ts ──► sampler.ts ──► IPC ──► UI
 (scripts)    (execFile)  (pure)       (pure)        (timer)       (bridge)
```

Every stage after `ps.ts` is pure and unit-tested. Only `ps.ts` touches the
machine, and only `sampler.ts` owns a timer.

## The single call (D-007)

One `powershell.exe` invocation per sample returns CPU load, memory, fixed
volumes, battery state and the top processes by working set as JSON. Properties
are named explicitly so the query stays fast, output is formatted to keep the
payload small, and repeated CIM singletons are coerced to arrays on read.

`ps.ts` uses `execFile` with an argv array — never a shell string — with
`-NoProfile -NonInteractive -ExecutionPolicy Bypass` and a **4 s timeout**. A
call that overruns is killed; the sample is recorded as unavailable and the loop
continues. Samples never queue: if the previous read is still in flight, the tick
is skipped.

## Cadence

| Window state | Interval |
| --- | --- |
| Visible | 3000 ms |
| Hidden / minimized | paused (`cadenceHiddenMs: 0`) |

Showing the window triggers an immediate read, so the first numbers after
summoning are fresh rather than up to 3 s old. Nothing polls while the window is
hidden, which is the common case since the app lives in the tray.

## Unavailable is not zero

A reading that did not arrive is `null`, and `null` survives the whole pipeline.
`observe.ts` emits a note such as "CPU load could not be read in this sample"
rather than a `0%` that would look healthy. Formatting helpers render `null` as
`unavailable`. This is deliberate: an assistant that reports a missing number as
zero is worse than one that admits it does not know.

## Findings

`observe.ts` holds the thresholds as a pure function of a snapshot:

- **CPU** — sustained high load warns; a single busy sample is only
  informational, because one 100% sample is normal.
- **Memory** — a free-memory floor warns, a lower floor is critical.
- **Volumes** — free space is checked per volume, not in total.
- **Battery** — wear (health below design capacity) and low charge are separate
  findings with different advice.
- **Startup** — a long startup list is informational, never a warning.

Each finding carries a severity, a plain-English title and detail, and the
evidence numbers it was derived from, so the UI can show why it was raised.

## Battery health (D-009)

Design capacity and cycle count are not available through CIM, so
`battery/report.ts` runs `powercfg /batteryreport /xml /output <temp>` **once**
per session, on demand rather than on the cadence, parses design vs full-charge
capacity, and caches the result. No battery, an unparseable report or a missing
file each produce `unavailable` with a reason — never `0%`.

Observed on this machine: `[battery] health 93.9%`.

## Cost

One short-lived PowerShell process per 3 s while visible, and no polling at all
while hidden. Every twentieth pass also refreshes the system details and the
startup list, which costs two extra spawns. Measured on the development machine
from the built app's log:

| Pass | Duration |
| --- | --- |
| 0 (cold: system + startup + live) | 7596 ms |
| 10 (live only) | 1410 ms |
| 20 (slow refresh) | 4117 ms |

Because samples never overlap, a slow refresh pass delays the next sample by a
second or so rather than piling up. A hung call is killed at 4 s and the pass is
reported as unavailable.

The renderer receives plain JSON over a context-isolated bridge; there is no
network I/O anywhere (D-002).
