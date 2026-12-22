# AEGIS free evaluator account setup

This change uses Supabase Auth for durable evaluator identities while keeping AEGIS's existing signed bearer-token contract. It does not migrate the research workspace's SQLite records; those records remain subject to the existing Render ephemeral-filesystem limitation.

## Free setup (no paid upgrade)

1. Create a Supabase project on the Free plan at https://supabase.com/dashboard.
2. In Project Settings → API, copy the Project URL and the publishable/anon key. Never use the service-role key.
3. In Authentication → URL Configuration, add `https://aegis-web-ienf.onrender.com` as a Site URL and allowed redirect URL if prompted.
4. In Authentication → Providers → Email, decide whether email confirmation is required. If enabled, evaluators must click the verification email before signing in. For a controlled research prototype, keeping verification enabled is recommended.
5. In Render, open the AEGIS backend service and add these environment variables (merge; do not replace existing variables):
   - `AEGIS_SUPABASE_URL` = the Supabase Project URL
   - `AEGIS_SUPABASE_ANON_KEY` = the Supabase publishable/anon key
6. Keep the existing `AEGIS_AUTH_SECRET` unchanged. It must be at least 32 characters. Do not paste secrets into GitHub, chat, or source files.
7. Save the backend environment changes and allow Render to deploy. The frontend deploys from the feature branch only after it is merged into the configured branch.

## Account and role behavior

- Public registration uses Supabase Auth; passwords are never stored by AEGIS.
- New registrations receive the AEGIS `reviewer` role. The frontend cannot choose or elevate a role.
- Reviewer access is read-only on protected `/api/v1/` write operations.
- Existing administrator-provisioned accounts in `AEGIS_USERS_JSON` continue to authenticate through the legacy path.
- Registration is rate-limited per source IP in each running backend process. This is a basic abuse-control layer, not a substitute for a production WAF.
- Supabase Free projects can pause after a week of low activity. They can be resumed from the Supabase dashboard.

## Important research-data limitation

This feature makes account identities durable in Supabase. It does **not** make the existing SQLite research records durable on Render Free. Do not collect real participant data until a persistent research-data database, backups, ethics approval, and data-retention arrangements have been reviewed and implemented.
