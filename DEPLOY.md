# Deploying TrustMesh

Use one free Render web service and one Supabase project. The browser and API share one origin. The server binds to the hosting port and refuses to boot in hosted mode without the required configuration.

1. In Supabase Authentication, create a confirmed teacher with an email and password. This is an application user, separate from the Supabase dashboard login.
2. In the project's Connect panel, copy the **Session pooler** Postgres connection URI, port 5432. Use a database role with permission to create private schemas in this database. Replace the password placeholder locally, URL-encoding reserved characters. Keep this URI private.
3. In Render select New Blueprint, connect the repository and choose main. Review render.yaml and keep the free plan. Set these five values in the Render secret fields.

| Name | Value |
|---|---|
| OPENROUTER_API_KEY | Server key from OpenRouter |
| DATABASE_URL | Complete Supabase session pooler URI |
| SUPABASE_URL | The project's HTTPS API URL |
| SUPABASE_PUBLISHABLE_KEY | Publishable key from Supabase API Keys |
| TEACHER_EMAILS | Comma-separated allowlist of confirmed teacher addresses |

Render generates APP_SECRET on creation. Keep it stable between deployments. It determines local agent keys. A replacement requires a planned identity migration. Do not expose any of these values in client code, Git commits or screenshots.

4. Check the deployed /health route, then sign in and load the fictional sample. Run a three-question mixed assessment. Review source evidence before approval. Sign out and sign back in to confirm persistence. Each teacher has a separate PostgreSQL schema. No existing local data is uploaded.
5. Run the three isolated safety demonstrations. These use temporary data. They do not consume OpenRouter quota.

## Public demo

Including `teacher@gmail.com` in TEACHER_EMAILS enables the public **Open demo** button. The demo uses that literal label to create a temporary in-memory classroom, without authenticating a Supabase user or sending mail. Each browser session is separate. The server limits the demo to 32 concurrent sessions, one hour each, three documents and five assessments per session. Live generation shares the process-wide free request budget. Keep private work behind **Private teacher sign-in**.

## Limits

Use one Render process and one replica. This prototype uses a per-process request guard (15 per minute, 45 per rolling day, reset on restart), and up to eight attempts per assessment. Provider quotas apply independently. Free model availability varies. Usage shows the latest 60 attempts for the signed-in teacher. A zero token count can indicate an unsuccessful attempt without a usage report. The free service can spin down. Restarting ends login sessions and stops unfinished generation. Review drafts expire after 30 minutes.

Only use fictional data. The hosted app stores normalized page text and job evidence on Supabase and transmits selected passages, instructions and answer options to OpenRouter providers. Use a dedicated demo project and do not enable public access to teacher schemas. This is a trusted classroom prototype, not a production system for confidential student records.
