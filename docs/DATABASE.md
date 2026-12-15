# Local database

Studyline stores `studyline.sqlite` in the Electron user data directory. SQLite uses WAL mode and full synchronization. `PRAGMA user_version` tracks migration compatibility. The current schema version is 1.

| Table | Contents |
| --- | --- |
| `records` | Validated JSON rows for subjects, sessions, tasks, exams, topics, mock scores, daily notes, and foreground app interruptions. The primary key pairs the collection name and record ID. |
| `app_state` | Settings, the active interval, and main and mini window bounds. |

A session has a stable ID, a source, a category, study or break status, optional task and topic references, and one or more elapsed-time segments. Each segment stores a UTC epoch start and elapsed milliseconds. The main process commits an old session and installs its replacement in one transaction. A timestamp checkpoint persists approximately every five seconds during active tracking. A crash converts the last confirmed checkpoint into an interrupted interval.

Reports group recorded segments by an IANA timezone and study-day rollover. Changing either setting reassigns historical reporting dates. Native exports use UTC timestamps for timed ICS events and record exports.

JSON export contains committed records and settings. Automatic JSON backups run once per calendar date when the app is running and keep up to 14 files. The SQLite backup uses `VACUUM INTO`. SQLite restore checks integrity before reading and validating its records. Restore replaces committed records and settings in a transaction. Finish the current session before restoring. SQLite backup captures window state, but restore keeps the current device's placement.
