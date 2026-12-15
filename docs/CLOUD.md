# Configure optional Supabase features

1. Create a Supabase project with email/password authentication.
2. Run `cloud/schema.sql` once in that project's SQL editor.
3. Set the project URL and publishable key in PowerShell. Use a publishable or legacy anonymous key. Keep privileged keys out of Studyline.

```powershell
$env:STUDYLINE_SUPABASE_URL = 'https://your-project.supabase.co'
$env:STUDYLINE_SUPABASE_PUBLISHABLE_KEY = 'your-publishable-key'
npm run dev
```

To configure a packaged copy, set those environment variables and launch the executable from the same shell. The sidebar shows **Study Groups** and **Leaderboard** after the app sees both variables. Email confirmation follows your Supabase settings.

Join a group, then choose which activity to share. Sharing starts off. Presence expires after 90 seconds without an update. Rankings use automatically tracked study time and cap contributions per account and day. The app shares activity in the selected group while signed in.

For personal cloud storage, use **Upload local records** and **Restore cloud backup**. A restore replaces local records after confirmation. Your cloud project has its own accounts, groups, messages, and access policies. This is an independent service.

The optional client makes requests from Electron's main process. Its session is held in memory. No local work requires Supabase.
