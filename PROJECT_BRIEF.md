# Project Brief

**Status:** product direction revised to **SAC v0.1** (`docs/SAC-spec-v0.1.md`);
implementation gated (D-011). M1–M2b exist as a Windows-only prototype; M3 and later
are not authorised. Phase 0 evidence lives in `docs/INVENTORY.md`,
`docs/PHASE0-VERIFICATION.md`, `docs/PHASE0-ASSESSMENTS.md` and `docs/PHASE0-SECURITY.md`.
**Product Owner:** the user. **Team Lead / implementer:** Freebuff.
**Product name:** not chosen (D-005). `Windows Assistant` is a placeholder.

**Current scope authority:** `docs/SAC-v1-first-release-scope.md` defines the first-release product boundary and implementation sequence. This older brief and the existing source describe the prototype baseline; where they conflict with the first-release scope, the new scope document takes precedence. The wider `docs/SAC-spec-v0.1.md` remains a long-term product reference, not blanket authorisation to build every future capability.

## Vision

A practical, keyboard-driven AI assistant for this Windows laptop that helps
understand, monitor, troubleshoot and automate the machine — behaving like a
capable system operator whose actions are always gated by an explicit
permission and safety layer.

Voice is out of scope for the initial version. The interaction layer is kept
modular so it could be added later without touching the automation engine.

## Verified environment

Measured on this machine, not copied from assumptions. Supersedes the numbers in
the original handover where they differ.

| Fact | Value |
|---|---|
| OS | Windows 11 Home Single Language, build **26300**, 64-bit |
| Laptop | HP Laptop 15-fd0xxx |
| CPU | 13th Gen Intel Core i5-1334U, **10 cores** |
| RAM | **15.7 GB** reported by Windows |
| GPU | Intel Iris Xe (integrated) |
| Display | 1920 × 1080, 60 Hz |
| Storage | SSD; **C:** 374.9 GB and **L:** 100 GB |
| Battery | 1 battery reported; health read on demand |

Doc drift worth remembering: the handover said the second partition was `D:`,
but this machine now exposes it as `L:`. Code never hardcodes drive letters.

Toolchain present: Node 26.5.1, Bun 1.4.2, PowerShell 5.1, CIM/WMI working.
**.NET SDK is not installed**, which is why the desktop shell is Electron rather
than WPF/WinUI (D-001).

## In scope (initial release)

- System awareness: CPU, memory, disk, battery, startup entries, hardware
  summary — every value traced to a query, with "unavailable" where Windows did
  not report it.
- Desktop interaction: chat-style command bar, Ctrl+Alt+Space summon key with
  conflict detection, tray presence, hide-on-Esc.
- Permission and safety layer: risk tiers, approval gates, verification,
  append-only audit log.

## Explicitly out of scope for now

- Voice interaction.
- Cloud accounts, sync, telemetry upload or any network transmission.
- Automatic updates and code signing.
- Destructive or system-changing actions (Milestone 3, gated on Product Owner
  approval of the exact action list).

## Guiding principle

Useful, reliable, safe Windows assistance in small testable milestones. Working
functionality beats elaborate agent orchestration; the AI team must reduce
effort, not become a second project.

## Milestones

| Id | Name | State |
|---|---|---|
| M0 | Team and workspace setup | done |
| M1 | System awareness | done |
| M2 | Desktop interaction | done |
| M2b | Permission and safety layer | done |
| M3 | Safe automation (profiles, file organisation, preview/undo) | not started — needs the allowed-action list |
| M4 | Troubleshooting (log collection, guided fixes, verified rollback) | not started |
| M5 | Memory and personalisation | not started |
