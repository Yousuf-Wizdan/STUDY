# Architecture

The Electron main process owns SQLite and the study clock. Renderer windows request validated commands through a sandboxed preload bridge and subscribe to state snapshots. Start, switch, and finish use synchronous main-process transactions. The tray, full-screen view, and floating timer use the same active session.

A study record stores running segments. The timer integrates monotonic elapsed milliseconds and journals them with wall timestamps. Pauses, sleep, and breaks create gaps. Study-day attribution uses an IANA time zone and configurable local rollover at report time.

The renderer formats the main process's last timer snapshot with one local display clock per visible window. That clock controls the display only. The main process tracks elapsed time independently. Reports and exports use the same day-attribution code.

The renderer cannot use Node.js or send arbitrary IPC. It loads local files under a restrictive content security policy. Node operations, native file dialogs, monitoring, and optional network access run in the main process. Optional cloud credentials come from environment variables. Supabase policies restrict group and backup records to the corresponding accounts.

Use the checked-in unit and Electron workflow tests to verify the boundary between these layers. The Electron test starts with a disposable profile and checks reopen behavior.
