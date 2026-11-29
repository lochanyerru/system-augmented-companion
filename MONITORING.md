# Monitoring

**Status:** awaiting phase approval — no monitoring exists or is authorised.

## Purpose

How the project would notice that something is wrong after release, and what is
explicitly not collected. SAC's privacy stance and the existing D-002 decision
(no network, no telemetry, no accounts) constrain this document more than any
convention does.

## What exists today

- A local JSONL audit log at `%APPDATA%\windows-assistant\audit.jsonl`: action id,
  risk, decision, outcome, verification result, short detail. Rotated at 5 MB with
  5 files. No message text, file names or file contents (D-008).
- Console logging from the main process, visible only in a terminal.
- Nothing leaves the machine. There is no crash reporting and no analytics.

## What does not exist

Anything remote: no uptime monitoring, no error aggregation, no usage metrics, no
dashboards. Adding any of it contradicts D-002 and would need a decision record and
Product Owner approval, neither of which exists.

## Owner

Team Lead, unassigned until a phase authorises the work.
