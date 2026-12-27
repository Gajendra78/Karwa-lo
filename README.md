# Karwa Lo V6 • Vercel + Turso

Party planner with private invitations, live RSVP, tasks, capped budgets, shared bills, manual settlements, ratings, private quotes and three public tools. No payment gateway or automatic messaging. This project uses Node 24, Vercel Functions and a Turso **libSQL** database over HTTPS. The server never falls back to temporary local storage on Vercel.

## Start here • no accounts required

Anyone can create a party. No registration code, login or password is used. Each new party has its own random 48-character guest code (24 random bytes) and a separate private organiser link. The share screen appears after creation.

- Share on WhatsApp opens a draft with the guest URL. You select the group and send it. Anyone with that URL, including recipients of a forward, can see date, venue, message, names, attendance, group budget, itemised expenses, payers and tasks. They can RSVP and update their own tasks. There is no public party directory. No guest URL is placed in the sitemap. Do not put sensitive details in group-visible fields.
- Personal limits and notes are visible to the organiser and that guest. Repayment records stay with organisers. Even totals can reveal an individual amount in a small group. Obtain friends' agreement before sharing. Personal RSVP links are only for the named friend.
- My parties uses a browser cookie. Save the private organiser link before clearing cookies or changing phones. Opening it grants edit and delete access for that party on that browser. Only save it on trusted devices. The link is removed from the address bar after opening. Replacing the guest link invalidates previous guest and personal links. It does not remove organiser access.
- Browser cookies also distinguish guest replies and private catalogue quotes. Ratings are per browser identity. Clearing cookies can create another identity. No identity or phone number verification.
- For V5 on the same Turso database, keep the same environment variables and hostname. Replace the project source with this version and redeploy. Do not import the same database again. Existing valid V5 sessions on the original browser are converted on the next organiser visit. Expired sessions require operator recovery. Old guest links keep restricted visibility until the host selects Replace link and sends the new full-plan link.
- Recovery for your own database only: put your Turso credentials and correct PUBLIC_ORIGIN in .env.local on your own computer. After npm ci run npm run recover in a private terminal to list IDs, then npm run recover -- PARTY_ID. Only a trusted database administrator should run this command. Never post the output, credentials or database backup publicly.

## 1. Turso

Create a new empty **libSQL** database at https://app.turso.tech/ near your users. Copy its database URL and create a database token with read and write permission including schema creation. Use a database token, not a platform API key. Do not paste the token into chat or commit it. Never put it in public/ or frontend JavaScript.

If you use the Turso CLI with an existing libSQL database, run the commands below in a private terminal. The second prints a secret.

    turso db show karwa-lo --url
    turso db tokens create karwa-lo

Replace karwa-lo with your database name. For a fresh deployment no SQL file or import command is required. The first API call creates the tables. If you have existing V4 data, read the migration section **before** sharing the new site.

## 2. GitHub and Vercel

1. Extract the ZIP. Push the extracted project files into a clean GitHub repository or a new branch. Ensure package.json, package-lock.json, vercel.json, public/ and api/ are at the same project root. Do not upload private files, data/, .env.local or node_modules. Keep the V4 version backed up. Do not mix in its old server.mjs or Docker configuration.
2. Import that repository at https://vercel.com/new . Choose the project root and Other as the framework if asked. Node.js 24.x, npm run build and dist are configured. Keep the api folder in the repository. Uploading only dist omits the backend.
3. Add the environment variables below in project settings. Use separate empty Turso databases for untrusted previews. Keep the database credentials server-side.
4. Deploy. If you changed variables after a deployment, redeploy. Use the production domain when sharing, not a protected preview URL. The URL must be accessible to guests.
5. Choose Plan a party without registration. Create a party and save the private organiser link separately. Copy Share invite into an incognito window. Submit a guest RSVP, check it in the host view and edit the venue. The guest view should update in about five seconds with the page visible and no modal open. Close or refresh the page to check persistence.

| Variable | Value |
|---|---|
| TURSO_DATABASE_URL | Required on Vercel. Use the complete libsql:// URL from your database. |
| TURSO_AUTH_TOKEN | Required on Vercel. Use the private database token. |
| PUBLIC_ORIGIN | Optional. Use the actual HTTPS website origin without a path for a custom domain. Otherwise Vercel's production URL is used when available. Rebuild after a domain change. |
| DISABLE_COUNTS | Set to 1 to disable aggregate growth counts. |

Free quotas are limited. Check plan eligibility, especially Vercel Hobby for personal non-commercial use. Visible pages check for changes every 5 seconds. Monitor function requests, duration and database usage. Anyone can create a party. Monitor quota use and apply rate limits at the hosting layer. Protect your credentials. Each guest link grants access to venue details. Send personal RSVP links only to their intended guest.

## 3. Windows or local testing

Install Node.js 24 LTS. Double-click start-windows.bat or run these commands from the extracted folder.

    npm ci
    npm test
    npm run build
    npm start

Open http://127.0.0.1:3000. Without Turso variables the local launcher alone uses data/karwalo.db. To test the actual Turso account locally, copy .env.example to .env.local and set the two Turso variables. Stop and restart the launcher. Do not share localhost invitations. npm test uses isolated test files, not the cloud account.

## 4. Optional V4 → V6 migration

For an existing Node V4 database, stop writes and back up the complete data directory including WAL sidecars. Use a consistent backup that opens locally. Keep it outside Git. Set .env.local on your computer to point to an empty Turso database and install packages with npm ci. From Windows, for example:

    npm run migrate -- "D:\PrivateBackup\data\karwalo.db"

This is a one-time batch import for a small party database. It checks that the target has no app records, keeps usernames, password hashes, party IDs, invitation tokens, budgets, replies, tasks, payments recorded manually, ratings, private quotes and aggregate counts, and verifies counts after insertion. Existing sessions and temporary caches are skipped. Use the recovery command below to get the private organiser link for each imported party. For a very large database the remote provider can reject a single batch. Keep the backup, inspect the target and use an appropriate database import if needed. Never retry blindly after a network timeout.

The stored link fragments remain valid. Existing full links require the same domain and path, or you must send new links from the new host. Guest cookies do not transfer across domains. Provide personal links to reconnect guests. V1/V2 browser data can be exported by placing migration/export-old.html on the original origin and opening it in the original browser. Import its private JSON through My parties → Import old party. Earlier snapshot links do not become dynamic.

## Using the planner

Include yourself in Squad if participating. Manually added friends should receive a personal invite from their own entry. Going friends contribute up to their stated limits, including zero. Confirm the split with your group. Costs are shared across all Going guests. Keep subgroup-only items separate. Settle up records actual exchanges manually. It does not send money. Replacing an invitation invalidates the earlier group and personal links.

Expenses → Drinks finder requires adult self-attestation. Only use in legally permitted contexts. Reference prices are partial, dated examples for Kerala and Odisha. The independent Tamil Nadu Reclaim Chennai integration was tested with documentation fixtures only. Other regions use private user-entered quotes. No ordering or delivery. Ratings are community votes. Verify local data and suitability before public deployment.

The pages /party-budget-calculator, /whatsapp-party-invitation and /house-party-checklist are built statically. Verify /sitemap.xml and /robots.txt before submitting to search engines. Run npm run report locally with .env.local to view aggregate tool loads and party creation counts from the configured database. Counts can include repeat requests. Read Growth-Plan.md for launch ideas.

## Troubleshooting

- Database unavailable — confirm the database type, URL, token, access scope and Vercel environment, then redeploy. The API path is POST /api/karwa. A browser GET to that endpoint is intentionally rejected.
- Static page only or missing API — verify the GitHub root, the api/karwa.js file, the framework preset and Vercel function logs. GitHub Pages cannot run this backend.
- Guests cannot open the site — share the public production domain and check deployment protection.
- The project was tested with local libSQL and the Vercel-style handler. A live cloud deployment requires your provider accounts.

Documentation: https://docs.turso.tech/sdk/ts/reference and https://vercel.com/docs/functions/runtimes/node-js . Outfit and Lucide notices are included in public/.