# SAC — First Release Scope and Foundation Plan

**Status:** Working baseline reflecting Product Owner decisions discussed through 2026-12-16. This document governs the first-release implementation scope where it differs from the earlier `docs/SAC-spec-v0.1.md` draft. It does not authorise later-release features.

## 1. Product identity

**System Augmented Companion (SAC)** is a character-based system companion that helps people understand, use, manage and troubleshoot their personal computer.

SAC is not a general-purpose chatbot and is not simply a Windows settings assistant. Its central purpose is to help users understand what is happening on their own device and become more confident and independent in using it.

The long-term vision may extend to other devices and platforms. The first release targets the existing Windows desktop prototype. Other platforms are not part of this release commitment.

## 2. First-release identity: the eyes inside the computer

The first release is a **character chatbot with read-only system awareness**.

SAC must be able to:
- hold a natural conversation about the computer and relevant computer concepts;
- answer questions about the device using readings it actually collected;
- explain unfamiliar processes, services, performance readings and startup behaviour;
- identify noteworthy conditions and explain the evidence behind them;
- guide the user through troubleshooting without changing the system;
- state clearly when information is unavailable, stale, uncertain or outside its capability.

The first release is the **eyes inside the computer**, not the hands on the system. SAC may observe, explain and recommend. It must not independently or directly change Windows settings, stop services, end processes, modify startup items, move files or perform other system-changing operations.

The AI model must not receive shell, PowerShell, filesystem-write, executor or arbitrary operating-system access. Model output is conversational text only in this release.

## 3. First-release overview areas

The six areas below must be understood and supportable through conversation. This does **not** authorise building the later interactive dashboard in this release.

| Area | First-release responsibility | Boundaries |
|---|---|---|
| **Processes** | Explain running applications and background processes, including relevant resource use. | Read-only. Background processes should be grouped/collapsed in any detailed presentation. No ending processes. |
| **Performance** | Explain CPU, memory, GPU, disk, network, temperature and battery readings where the operating system or hardware provides reliable data. | Never invent a reading. Unavailable sensors must say unavailable; do not substitute zero or estimates. |
| **Startup Apps** | Explain startup entries, publisher and startup impact where those details can be reliably collected; provide reasoned recommendations. | Read-only. SAC does not enable or disable entries. |
| **App History** | Explain available application resource history and trends. | Distinguish CPU time/resource use from time a person actively used an app. Any active-usage tracking requires a clear privacy choice and must be technically supported. |
| **Users** | Explain signed-in Windows users/sessions and relevant information that Windows exposes. | Read-only. Do not imply that a session listing is the same as every account registered on the device. |
| **Services** | Explain Windows services, their status, purpose and dependencies where available. | Read-only. No starting, stopping, disabling or modifying services. |

The current prototype only partially supports Processes, Performance and Startup Apps. App History, Users and Services are not implemented as SAC overview areas yet. The existing action audit log is not App History.

## 4. Character and interaction

- Launch with a small default robot companion.
- The character is present but must not obstruct the user's work or dominate the interface.
- Its presence combines subtle idle presence with visible participation when the user is interacting.
- The companion-first identity is the guiding experience direction; it must remain practical and clear rather than becoming a game interface.
- The first release does **not** include proactive conversation initiation or user-facing personality controls. These are separate future updates.
- User-generated characters, custom voices, catchphrases, expanded expressions and environmental presence are future-update capabilities, not first-release commitments.
- The later interactive dashboard and direct bot/dashboard interaction are also out of scope for this release.

## 5. Language-model approach

The agreed direction is an **optional cloud language model using the user's own API key (BYOK — Bring Your Own Key)**.

The first implementation should keep the application independent of any single model provider:
- define a narrow provider interface inside SAC;
- choose and integrate one provider only after the provider and initial usage budget are decided;
- do not bundle a shared developer API key;
- do not put API keys in the renderer, browser storage, source files, Git history or logs;
- choose a secure OS-backed credential-storage method before implementing key storage;
- keep the model client in the trusted Electron main process, behind validated IPC;
- keep local telemetry collection independent of the model provider;
- send only the minimum relevant device context, and only after the user has been clearly told what will be shared and has allowed it;
- send no files, folder contents or unrelated personal data to the model;
- allow no model-generated action execution in the first release.

Provider, model name, budget controls and the exact consent experience for sharing device readings remain open design decisions. No provider-specific network integration should be started until those are decided.

Local language-model execution is a future update. A no-key fallback experience must be designed honestly; it must not pretend that deterministic commands provide unrestricted conversation.

## 6. Privacy and safety requirements

1. System readings are collected and processed locally by SAC.
2. The only intended first-release network use is a user-configured language-model provider request. No analytics, advertising, telemetry upload, account sync or unrelated network calls are permitted.
3. Before relevant device readings are included in a cloud request, SAC must explain what will be shared and obtain the user's permission according to an approved consent design.
4. A model must not run commands, write files, change settings, manage services, terminate processes or call the system executor.
5. No system-changing action is included in the first release.
6. Read-only access to folders or file contents still requires explicit permission; it must never be assumed from general device-awareness permission.
7. Before any future action-capable update, SAC must explain the action, likely outcomes and risks, request explicit approval, execute only within the approved scope, verify the result and record the outcome.
8. User control remains the authority. A model suggestion is never permission.

## 7. Existing prototype baseline

The GitHub repository currently contains a Windows-only Electron, TypeScript and React prototype. It already has:
- local CPU, memory, drive-capacity, battery and top-process readings;
- basic system information and startup-entry collection;
- threshold-based findings;
- a deterministic command bar;
- a desktop shell, tray/shortcut handling and an action audit log;
- an initial permission-gate architecture.

It is not yet the first release of SAC. The existing UI is a status screen with a command bar, History and Settings—not the agreed character chatbot.

### Source-inspection findings to address

These are observations from reading the current source, not claims of runtime verification:
- The startup PowerShell query selects `Name`, `Command` and `Location`, while the mapping reads lowercase `name`, `command` and `location`. JavaScript property names are case-sensitive, so this needs correction and a test.
- Some system fields default missing readings to `0`, which can turn an unavailable value into a false measurement. The data model and parsing should preserve unknown values.
- The live collector does not yet collect the six overview areas in the required depth.
- The current history view is an action audit log, not application resource/usage history.
- The current command handler is deterministic and recognises a small set of regular-expression patterns; it is not a natural-language chatbot.

The source review did not run the app or execute the test suite. These findings must be reproduced and verified during implementation.

## 8. Recommended build sequence

Work in small, reviewable tasks. Each task follows **Plan → Build → Test → Evaluate**. No task should silently expand the release scope.

1. **Establish a trustworthy read-only foundation.** Audit and correct the existing telemetry mappings, unavailable-value handling, sampler behaviour and known safety defects. Add tests before expanding the collector.
2. **Complete the six read-only overview capabilities.** Implement and verify each area incrementally, starting from the data already available. Use real Windows readings and explicit unavailable states.
3. **Build the conversational interface.** Replace the command-bar-only interaction with the first-release chatbot flow and integrate the default robot companion. Do not add proactive initiation or personality settings.
4. **Add the optional model connection.** Finalise provider, budget, secure key storage and device-context consent before enabling provider requests. Keep model access text-only and separate from system execution.
5. **Evaluate the first release.** Test accuracy, privacy boundaries, resource use, clear explanations, failure handling and the refusal to perform system-changing actions.

## 9. Explicit exclusions from the first release

- System-changing actions or autonomous remediation.
- Interactive dashboard controls or bot-driven dashboard operations.
- Proactive conversation initiation.
- User-configurable personality controls.
- Custom/generated characters, custom voice and catchphrase controls.
- Local language-model execution.
- Voice conversation.
- Mobile support or cross-device synchronization.
- General-purpose AI capabilities unrelated to the user's device-companion purpose.

## 10. Acceptance principles

The first release is not ready merely because it builds. It must demonstrate that:
- all six overview areas have clearly defined, working read-only behaviour;
- every displayed measurement has a real source and timestamp or is marked unavailable;
- SAC separates measured facts from interpretation and uncertainty;
- cloud requests occur only through the user's configured provider and the approved consent flow;
- API credentials are never exposed to the renderer or written to source control/logs;
- the model cannot execute system operations;
- the character and chatbot remain usable without obscuring the user's work;
- automated tests and a documented manual evaluation pass before release acceptance.

**Product Owner approval is required for any material change to these boundaries.**
