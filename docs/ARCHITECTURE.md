# Architecture

The Electron main process owns SQLite and the study clock. Renderer windows request validated commands through a sandboxed preload bridge and subscribe to state snapshots. Start, switch, and finish use synchronous main-process transactions. The tray, full-screen view, and floating timer use the same active session.

A study record stores running segments. The timer integrates monotonic elapsed milliseconds and journals them with wall timestamps. Pauses, sleep, and breaks create gaps. Study-day attribution uses an IANA time zone and configurable local rollover at report time.

The renderer formats the main process's last timer snapshot with one local display clock per visible window. That clock controls the display only. The main process tracks elapsed time independently. Reports and exports use the same day-attribution code.

The renderer cannot use Node.js or send arbitrary IPC. It loads local files under a restrictive content security policy. Node operations, native file dialogs, monitoring, and optional network access run in the main process. Optional cloud credentials come from environment variables. Supabase policies restrict group and backup records to the corresponding accounts.

Use the checked-in unit and Electron workflow tests to verify the boundary between these layers. The Electron test starts with a disposable profile and checks reopen behavior.

The optional browser companion adds one MV3 service worker per paired profile. Electron projects the authoritative session into encrypted, revisioned snapshots over an authenticated loopback socket. The worker owns all browser policy: one runtime updates declarative rules, tracks verified YouTube course evidence, serializes unlock requests, and routes the intervention page. Content scripts only observe and clean YouTube documents; they never decide access or send browsing history to Electron. Blocking, approvals and clean-view preferences are persisted by the desktop's validated local command. Disconnect clears every rule and exception in the browser, while the study clock and Windows app limits stay independent.
