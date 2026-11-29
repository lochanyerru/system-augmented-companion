# System Augmented Companion (SAC)
## Master Product & Team Specification — Draft v0.1

**Status:** Working master brief. Product direction and team protocol are established; technical choices and release scope still require review and approval.

**Product name:** System Augmented Companion  
**Short name:** SAC  
**AI character name:** Chosen by each user; not fixed by the developers.

---

## 1. Product vision

SAC is an independent, open-source, cross-platform personal AI device assistant intended for PC and mobile. It should feel like a natural companion on the user's device while remaining an application that people install and launch themselves.

SAC combines two primary purposes:

1. **General AI conversation:** users can ask, discuss, learn, brainstorm, code, and clarify.
2. **Device assistance:** users can understand, monitor, troubleshoot, and carry out approved workflows on their device.

SAC is not a Windows-only product and must not be described or branded as “Windows Assistant.” GitHub is the intended public distribution and collaboration home so other people can obtain the project. Actual supported operating systems and release targets must be decided before implementation commitments are made.

## 2. Product identity and personalization

- Application/product name: **SAC — System Augmented Companion**.
- The AI character has a separate name from the application.
- Each user chooses the character's name during first-time setup.
- The user can change the character's name later in settings.
- The character name must be stored as a user preference, not hardcoded as a universal bot name.
- The user selects a character during setup. Character catalogue, art style options, and the extent of appearance customization remain to be designed.
- The character's appearance and name should be independent of conversation history and other user data; changing a name should not erase conversations.

## 3. Core PC experience: two launch paths

SAC has two PC launch experiences. They use the same assistant, settings, character, and data; the difference is the presentation.

### 3.1 Keyboard shortcut — compact side-panel mode

Target user flow:

1. The user turns on the laptop.
2. The user presses the configured keyboard shortcut.
3. SAC launches into a compact panel positioned on the **right side** of the screen.
4. The selected mini-chibi character appears as a separate floating desktop element, outside the panel/window.
5. The side panel shows a compact device overview and shortcuts to assistant functions.
6. The user can continue working in other applications while the panel and character remain accessible.

The shortcut must be able to launch SAC into side-panel mode even when the full application has not already been opened. The implementation mechanism is not yet selected. Do not assume that this requires SAC to show its interface automatically at Windows sign-in. The user has not requested an automatically displayed dashboard at startup.

### 3.2 Normal application launch — full-screen mode

Target user flow:

1. The user searches for SAC (for example, through the operating system's app search or Start menu).
2. The user clicks the SAC application.
3. SAC opens its full-screen dashboard.
4. The selected chibi character remains a separate floating desktop element rather than being confined inside the dashboard window.

“Full-screen” is the intended normal-launch presentation. The exact window behaviour (true exclusive full screen versus maximized/resizable window) is a design decision to validate during UX planning.

### 3.3 Character and window relationship

- The character is outside the main application window as a separate floating desktop companion.
- The right-side panel and full-screen dashboard are application interfaces; the character is a distinct visual element.
- The user should be able to access the assistant without the character covering important work.
- Positioning, dragging, hiding, scaling, click-through behaviour, multi-monitor behaviour, and character visibility controls require UX and platform review.
- The app should not force the character to remain visible after the user exits SAC.

## 4. Character direction

The character should be a **mini-chibi-style companion**: small, approachable, and visually distinct. It should not dominate the screen or consume excessive resources.

The user selects the character and gives it a personal name. Possible animated states for later design include idle, thinking, responding, happy, confused, busy, and sleeping. These are suggestions for the design stage, not a requirement to build complex animation in the first release.

Keep character rendering modular so the character art/animation can be changed without rewriting the chat, device tools, or model integration.

## 5. Main dashboard and device overview

The full dashboard's first screen should provide an overview of the device, including:

- Device and operating-system information.
- Performance readings, such as CPU and memory usage.
- Storage and disk information.
- Battery information and battery health where available.
- Temperature readings only when reliable hardware telemetry is available.
- Application usage/history information, subject to platform support and explicit privacy controls.
- Direct access to relevant system settings.
- A menu for more detailed device information and tools.
- A clear entry point to Chat mode and Implementation mode.

The dashboard should present important information simply. Detailed information should be available through the device menu rather than forcing every metric onto the first screen.

### 5.1 Device menu — proposed sections

The menu may include:

1. Hardware information.
2. Processor and memory details.
3. Storage and disk information.
4. Battery information.
5. Operating-system information.
6. Installed applications.
7. Startup and background applications.
8. Network information.
9. Drivers and update status.
10. System settings and diagnostics.

This is a proposed information architecture. Each section must be checked for platform permissions, privacy, feasibility, and usefulness before implementation.

## 6. Two operating modes

### 6.1 Chat mode — general-purpose conversation

Chat mode is the user's everyday AI conversation space. The user should be able to:

- Ask questions about a broad range of topics.
- Talk through ideas and discuss concepts.
- Ask for coding and technical assistance.
- Learn new subjects and solve problems.
- Ask follow-up questions and clarify doubts.
- Request examples, simpler explanations, or deeper technical detail.

**Communication requirement:** Use clear, simple language by default. Avoid unnecessary jargon. When the user says an explanation is unclear or they do not understand, explain the idea again in a different, clearer way—using examples or steps where useful. Give deeper explanations when requested. Do not equate “simple” with incomplete; explanations must still be accurate and sufficiently clear.

Chat mode should have conversation history and a way to start a new chat. The detailed memory model, retention controls, export/delete controls, and any synchronization are still to be designed.

### 6.2 Implementation mode — device intelligence and assistance

Implementation mode contains four major capability groups already discussed for SAC:

#### A. Proactive device monitoring

Potential monitoring includes:
- CPU usage.
- RAM usage.
- Temperature, only where reliable telemetry is available.
- Disk capacity and free space.
- Battery condition and health, where available.
- Startup and background applications.
- Driver and operating-system update status.

SAC should explain noteworthy findings and cite the actual readings or evidence behind them. Missing or failed measurements must be shown as unavailable or stale, never silently converted to zero.

#### B. Multi-step workflows

Examples include:
- Meeting preparation.
- File organization with a preview before changes.
- Reviewing and managing startup applications.
- Device-use profiles such as Gaming, Battery Saver, Coding, and Study.

Workflows must show what they intend to do before making changes. A profile name does not grant permission to change settings automatically.

#### C. Troubleshooting and problem-solving

Capabilities may include:
- Investigating system errors.
- Examining relevant logs.
- Identifying likely causes and explaining evidence.
- Guiding the user to relevant settings.
- Proposing fixes.
- Carrying out approved fixes.
- Checking the resulting device state.
- Supporting rollback only when a reliable reversal is known and verified.

#### D. Memory and personalization

Potential information includes:
- User preferences.
- Relevant prior actions.
- Device changes made through SAC.
- Previously encountered issues.
- Helpful workflow preferences and suggestions.

Memory must be transparent and user-controllable. The user should be able to understand what is retained and manage it. Avoid collecting unrelated personal information.

## 7. Mobile and cross-platform direction

SAC is intended for both PC and mobile. The mobile experience should preserve the product identity, selected character, user-selected character name, Chat mode, and appropriate device-assistance capabilities.

Do not assume that a desktop floating character, global keyboard shortcut, background monitoring, or direct system settings control can work identically on Android and iOS. Mobile operating systems have different permission and background-execution models. Design a platform-appropriate experience and clearly document differences.

Still undecided:
- Which mobile platform is the first target (Android, iOS, or both).
- Which desktop platforms beyond Windows are in scope and in what order.
- Which capabilities are shared across platforms and which are platform-specific.
- Whether users will have optional account-based synchronization across devices.

## 8. Safety, permissions, and trust boundary

SAC must assist the user without giving the AI unrestricted control over the device.

Required principles:

1. Separate AI planning from operating-system execution.
2. AI-generated plans are structured data, not executable code.
3. A trusted application policy layer decides whether an action is allowed, needs approval, or must be denied.
4. A trusted executor maps approved action identifiers and validated parameters to known application operations.
5. Read-only operations may generally run without confirmation, subject to privacy settings.
6. Actions that modify files or settings must show a preview and request approval.
7. Higher-risk actions require stronger confirmation and must not be silently bundled.
8. Do not automatically elevate to administrator privileges.
9. Verify the actual resulting device state after an operation; an exit code alone is not sufficient proof of success.
10. Record meaningful action decisions and outcomes in an audit history without unnecessarily recording conversation text or file contents.
11. Never promise rollback unless a reliable rollback procedure exists and the restored state can be checked.
12. The user remains in control of device changes, permissions, data, and releases.

A proposed architecture is: **planner → structured action descriptors → policy gate → approval (when required) → trusted executor → state verification → audit record**. The exact implementation must be reviewed for each target platform.

## 9. AI team and authority

The four AI participants must be actively involved throughout the project. Their role labels describe their primary strengths; they do not limit participation to one stage.

### Product Owner — User

- Owns the product vision and priorities.
- Defines and approves requirements.
- Approves major technical/product decisions and development milestones.
- Decides whether features are accepted and releases are authorized.
- Retains final authority when agents disagree.

### Freebuff — Team Lead and Orchestrator

- Coordinates the work and task board.
- Delegates and tracks tasks.
- Maintains shared project context and decision records.
- Integrates deliverables and gathers evidence.
- Reports progress, blockers, disagreements, and risks.
- Must not treat its role as permission to bypass Product Owner approval.

### ChatGPT — System Architect

- Helps define product requirements and system architecture.
- Turns approved requirements into technical specifications and interfaces.
- Plans feature behaviour, data flows, and acceptance criteria.
- Evaluates whether implementation satisfies the approved requirements.
- Participates in cleanup strategy, feature engineering, and monitoring analysis.

### Claude — Independent Reviewer and Critical Evaluator

- Challenges assumptions and technical decisions.
- Reviews code quality, security, privacy, maintainability, and edge cases.
- Evaluates designs and implementation independently.
- Identifies regressions and missing tests.
- Reviews changes after implementation and periodically audits the project.

### Antigravity — Development Engineer

- Investigates technical feasibility and prototypes.
- Implements approved features.
- Cleans and refactors approved code.
- Reproduces and fixes defects.
- Adds or updates tests and implementation documentation.
- Reports implementation limitations rather than hiding them.

## 10. All four AIs participate in every lifecycle stage

| Stage | Freebuff | ChatGPT | Claude | Antigravity |
|---|---|---|---|---|
| Planning | Coordinates scope, tasks, dependencies | Architecture, requirements, acceptance criteria | Challenges assumptions, risks, alternatives | Feasibility assessment and prototypes |
| Cleaning | Repository inventory and task tracking | Architecture/codebase assessment and cleanup plan | Independent code, dependency, security, duplication audit | Executes approved cleanup and refactoring |
| Building | Delegation, integration, progress evidence | Component design, interfaces, technical guidance | Reviews design and code changes | Implements approved code and tests |
| Feature engineering | Collects requirements and prioritizes work | Designs feature logic and user workflows | Challenges usefulness, safety, edge cases | Prototypes and implements approved features |
| Evaluation | Coordinates test runs and consolidates results | Checks requirement coverage and acceptance | Independent quality, security, regression review | Reproduces failures and fixes defects |
| Monitoring | Tracks issues, tasks, builds, releases | Analyses trends and recurring problems | Periodic security and regression audits | Implements maintenance and performance fixes |

Every substantial task should show evidence of contribution from all four agents. A contribution can be a review, a feasibility finding, a test, a design decision, an implementation, or a documented objection; it does not mean every AI must edit the same code.

## 11. Collaboration workflow

For each major feature or work package:

1. **Intake:** Freebuff records the request, context, scope, dependencies, and questions.
2. **Architecture:** ChatGPT proposes requirements, design, interfaces, risks, and acceptance criteria.
3. **Independent challenge:** Claude reviews the proposal and records objections, alternatives, and risks.
4. **Feasibility:** Antigravity assesses implementation effort and technical constraints; prototypes only when authorized.
5. **Decision:** Freebuff consolidates the proposals and disagreements. The Product Owner approves, rejects, or requests changes.
6. **Implementation:** Antigravity implements the approved task; other agents contribute according to the task plan.
7. **Review:** Claude independently reviews the actual change. ChatGPT checks requirement and architecture alignment.
8. **Integration and testing:** Freebuff coordinates integration and evidence collection. Antigravity fixes defects. All agents can raise issues.
9. **Acceptance:** Freebuff presents the evidence and unresolved issues. The Product Owner decides whether to accept the feature.
10. **Monitoring:** The team tracks regressions, user feedback, and maintenance needs after acceptance or release.

Agents must be allowed to disagree. Record important disagreements and the rationale for the final decision. Do not manufacture consensus or mark a task complete merely because one agent says it is done.

## 12. Shared project workspace and records

The repository should become the shared source of truth. Proposed documents:

- `PROJECT_BRIEF.md` — product vision, scope, and principles.
- `ARCHITECTURE.md` — current approved architecture.
- `TEAM_RULES.md` — roles, workflow, permissions, and collaboration rules.
- `TASK_BOARD.md` — tasks, owners, status, dependencies, and blockers.
- `DECISION_LOG.md` — decisions, alternatives, objections, approver, and date.
- `FEATURE_SPECS.md` — approved feature specifications.
- `CODE_REVIEW.md` — independent review findings and resolutions.
- `TEST_PLAN.md` — test strategy and acceptance criteria.
- `EVALUATION_REPORT.md` — test outcomes and quality evaluation.
- `MONITORING.md` — known issues, release health, and maintenance.
- `CHANGELOG.md` — user-visible changes.

Each substantial work item should record: task ID, requirement, owner, contributors, files changed, tests run, review findings, unresolved risks, and Product Owner decision.

## 13. Practical agent-integration reality

The intended collaboration is genuine and evidence-based, but the current tools must not be assumed to have direct communication with one another.

- First establish coordinated collaboration through shared repository files and explicit handoffs.
- Verify each tool's real access to the repository, files, and task system.
- Do not claim that an agent has reviewed, tested, or changed something unless there is evidence.
- Automated agent-to-agent delegation can be added only after the required supported integrations, APIs, credentials, and permissions have been verified.
- Keep a clear distinction between **manual coordinated collaboration** and **automated agent orchestration**.

## 14. Approval gates — mandatory

These gates are intended to prevent another premature build.

1. The current product brief is a planning document, not authorization to start implementation.
2. Freebuff must not interpret its Team Lead role as permission to begin building.
3. Repository inventory and read-only assessment may be proposed as a separate task; edits, cleanup, refactoring, or feature implementation require explicit authorization.
4. Before any implementation phase, all four agents must contribute to the plan and review it.
5. The plan must identify scope, non-goals, technical choices, risks, tasks, acceptance criteria, tests, and rollback/recovery approach where applicable.
6. The Product Owner must explicitly approve the relevant phase or work package before code changes begin.
7. A change in product direction or major architecture requires renewed approval.
8. Completion requires test and review evidence; a status message alone is not evidence.
9. A release requires a separate acceptance decision by the Product Owner.

**Current gate status:** The SAC product direction and four-agent operating protocol have been established in conversation. This document does not itself authorize a new build, code cleanup, or release. The already-built application must first be inventoried and evaluated before deciding what to retain, change, or replace.

## 15. Existing application and technical decisions

An earlier application was built under the narrower “Windows Assistant” concept. Treat it as an existing codebase to inspect, not as the definition of SAC.

Earlier technical proposals included Electron, TypeScript, React, electron-vite, and Bun for the desktop prototype, plus Windows CIM/PowerShell integrations for telemetry. These choices are **not final approved SAC architecture**. They must be reassessed against:

- The cross-platform PC and mobile goal.
- The floating character and two launch modes.
- Performance constraints on ordinary laptops.
- Security and permission boundaries.
- Packaging, updates, installation, and GitHub distribution.
- Platform-specific limitations and maintenance costs.

Do not select a mobile framework or promise Android/iOS support until feasibility and scope are reviewed.

## 16. Initial hardware development target

The first known PC development target is an HP Laptop 15-fd0xxx with an Intel Core i5-1334U, 16 GB RAM, integrated Intel Iris Xe graphics, a 1920×1080 60 Hz display, SSD storage, and Windows 11 Home Single Language. Exact SKU, storage model, battery health, and some telemetry availability remain to be verified on the actual device.

SAC should be lightweight and must not assume that this laptop can run a large local language model. AI provider and local/cloud model strategy remain undecided. Voice mode is not part of the initially planned experience unless the Product Owner later adds it.

## 17. Suggested repository task sequence (not yet authorized)

This is a proposed sequence for the team to review, not a build command:

1. **Read-only inventory:** inspect the existing application, repository, dependencies, build scripts, tests, and current behaviour. Record what works and what does not.
2. **Product/UX specification:** define the side panel, full dashboard, floating character, first-run personalization, Chat mode, Implementation mode, and mobile experience.
3. **Architecture review:** compare viable desktop/mobile architecture options and document trade-offs.
4. **Foundation plan:** define shared contracts, data storage, provider integration boundaries, telemetry boundaries, and permission architecture.
5. **Vertical-slice proposal:** identify the smallest useful end-to-end experience for user approval.
6. **Implementation only after approval:** execute the approved work package with the four-agent workflow.

## 18. Open decisions to resolve before implementation

- First desktop release target(s): Windows first is the current practical target, but confirm other desktop platforms and priority.
- First mobile release target: Android, iOS, or both.
- Desktop and mobile framework choices.
- AI model/provider strategy, cost controls, and whether users can bring their own API keys.
- Local-only versus optional account/cloud synchronization.
- Exact keyboard shortcut and reliable launch mechanism when SAC is not already running.
- Side-panel dimensions, behaviour, dismissal, and multi-monitor support.
- Full-screen versus maximized-window behaviour.
- Character catalogue, animation style, accessibility, and customization options.
- Device activity/application-history scope and privacy controls.
- Memory retention, export, and deletion controls.
- Exact Implementation-mode actions allowed in the first release.
- Packaging, update, signing, and release process for GitHub.
- How the four agents will access a shared workspace and whether automated orchestration is feasible.

## 19. Definition of a successful SAC feature

A feature is not complete simply because code exists. Before acceptance it should have:

- An approved user requirement and specification.
- A clear, working user flow.
- A documented technical implementation.
- Relevant automated tests and, where needed, manual test evidence.
- Independent review findings and their resolution.
- Permission and privacy checks where device data or actions are involved.
- Known limitations and failure behaviour documented.
- Product Owner acceptance.

## 20. Team operating principle

**Four AIs. One shared project. One source of truth. One decision-maker.**

- Freebuff coordinates.
- ChatGPT architects.
- Claude challenges and reviews.
- Antigravity builds and maintains.
- All four contribute across planning, cleaning, building, feature engineering, evaluation, and monitoring.
- The Product Owner controls the product direction and approves implementation and releases.

**No premature implementation. No fictional integrations. No unverified completion claims.**
