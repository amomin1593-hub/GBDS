# GBDS Portal — GIFT Blood Donor Society

Donor register, blood requests, and team management for the GIFT Blood Donor Society, built on the
**GBDS_Record_Management** database structure (session 2026–2027).

- **Public website**: live donor board by blood group, donor sign-up, blood request form, request tracking by reference code, upcoming drives.
- **Team portal** (sign-in required): blood requests with automatic donor matching, donor register, donation history, events, tasks, meeting minutes, executive directory, and import from Excel.
- **Database**: Supabase (Postgres) with row-level security, so donor and patient contact details are visible only to signed-in, owner-approved active executives.
- **Backups**: a Python script that saves the whole database to one Excel workbook, plus a weekly GitHub Action that runs it.

Stack: Next.js 15 (App Router, TypeScript, Tailwind CSS 4) · Supabase · Python 3 for backups · Netlify hosting.

---

## 1. Set up Supabase (about 10 minutes)

1. Create a project at [supabase.com](https://supabase.com). Pick the region closest to Pakistan (for example Mumbai or Singapore).
2. Run migrations `0001`, `0002`, and `0003` in order in **SQL Editor**. On an existing site, follow the upgrade steps below.
3. Go to **Authentication → Sign In / Providers → Email** and keep **Confirm email** and **Secure email change** enabled.
4. Go to **Authentication → URL Configuration**:
   - **Site URL**: your Netlify address, for example `https://gbds.netlify.app`
   - **Redirect URLs**: add `https://gbds.netlify.app/**` and `http://localhost:3000/**`
5. Go to **Project Settings → API** (or **API Keys**) and copy the **Project URL** and the **anon / publishable** key.

> Want to show the team a full demo first? Create a *second*, separate Supabase project, run the schema,
> then run `supabase/seed_demo.sql`. It fills in 140 made-up donors, requests, events, tasks and meetings.
> Never run the demo file on the real database.

## 2. Run it on your computer

Needs Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local      # then paste your Supabase URL and anon key into .env.local
npm run dev                     # open http://localhost:3000
```

Use **Team sign in** with either of the two owner email addresses defined in migration `0003`.
An owner who is new to the portal creates an account and verifies their email first.
Other verified users are sent to a waiting screen until an owner reviews their access request.

## 3. Push to GitHub

```bash
git init
git add .
git commit -m "GBDS portal"
git branch -M main
git remote add origin https://github.com/<your-account>/gbds-portal.git
git push -u origin main
```

Make the repository **private**: the backup workflow stores files containing phone numbers.
`.env.local` is already ignored, so your keys won't be uploaded.

## 4. Deploy on Netlify

1. **Add new site → Import an existing project → GitHub** and choose the repository.
   Netlify reads `netlify.toml` and detects Next.js on its own.
2. Before the first deploy, open **Site configuration → Environment variables** and add:

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key |
   | `NEXT_PUBLIC_HELPLINE` | optional, the society's helpline number, shown on the public site |

3. Deploy. After changing any variable, trigger a new deploy so it takes effect.
4. Put the final Netlify address into Supabase's **Site URL** and **Redirect URLs** (step 1.5).

Do **not** add the service role key to Netlify. The website never needs it.

## 5. Bring in your Excel sheet

Sign in → **Import from Excel** → choose the `.xlsx` (or `.csv`). Column headings such as *Name*,
*Blood Group*, *Mobile No*, *Roll No*, *Department*, *Semester*, *Last Donation* are recognised automatically.
You'll see a preview that flags bad blood groups, invalid numbers and duplicates before anything is saved.
Every list in the portal also has an **Export** button that downloads a CSV for Excel.

## 6. Backups (Python)

```bash
pip install -r scripts/requirements.txt
# add SUPABASE_SERVICE_ROLE_KEY=... to .env.local (Supabase → Project Settings → API keys → service_role / secret)
python scripts/backup.py
```

This writes `backups/GBDS_Record_Management_<date>.xlsx`, one sheet per table.

**Automatic weekly backup:** in GitHub, open **Settings → Secrets and variables → Actions** and add
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The workflow in `.github/workflows/backup.yml` runs every Sunday
night (Pakistan time) and keeps each workbook for 90 days under the **Actions** tab. You can also run it by hand from there.

---

## Who can do what

| Access level | Can do |
|---|---|
| **Viewer** | See everything, including contact numbers |
| **Coordinator** | Also add and edit donors, requests, donations, events, tasks and meetings; import from Excel |
| **Admin** | Also manage the executive directory and access levels, and delete records |
| Not signed in | Only the public pages: register as a donor, request blood, track a request, see totals |

To give someone access: an admin adds them under **Executive team** with their email, then they create an account
on the sign-in page with that same address.

**Handover to a new team:** mark outgoing members *Inactive* (their portal access stops immediately) and add the new team
with the new session, for example `2027-2028`. Executive records can't be deleted; the database refuses.

## How the document's requirements are met

| Requirement in *GBDS Database Structure* | Where |
|---|---|
| All 10 tables with the listed attributes | `supabase/migrations/0001_gbds_schema.sql` |
| Primary key on every table, foreign keys between them | identity primary keys; `references …` on every `_id` / member column |
| Roll numbers unique for students, optional for faculty | `unique` + check `roll_number_required_for_students` |
| Prevent duplicate donor registrations | unique mobile number and roll number; numbers are normalised (`+92 300…`, `0300-…` → `0300…`) first |
| Never delete executive records, set Inactive | delete is blocked by a trigger; no delete permission exists |
| Dropdowns for blood groups, statuses, departments, priorities | Postgres enum types, mirrored in `src/lib/constants.ts` |
| Date and contact number formats | `date` / `time` columns; `03XXXXXXXXX` checks on phone numbers |
| Contact details only for authorised members | row-level security on every table; the public site only calls four functions that return no personal data |
| Regular backups | `scripts/backup.py` + weekly GitHub Action |
| All 8 relationships (donor → donations, request → donations, member → tasks, event ↔ members, meeting → attendees and action points, event → tasks) | foreign keys, shown together on the request, donor, event and meeting pages |

**Additions beyond the document**, all optional to use:

- Donation status **Scheduled**, for donors who've agreed to donate but haven't yet.
- `last_external_donation` on donors, plus automatic eligibility: a donor is *ready* when available, consented, and 90+ days past their last donation. Change the gap in `donation_gap_days()` and `DONATION_GAP_DAYS`.
- `public_ref` on requests (the code attendants use to track), `source` (website, phone, walk-in), and `closed_at`.
- `email`, `access_level` and `academic_session` on executives, for portal sign-in and handovers.
- `is_public` on events, to choose which drives appear on the homepage; `event_id` on donations, for camp donations.
- Requests move to *In Progress* when a donor is lined up and to *Completed* when enough units are donated. Task and action-point completion dates fill in automatically.

## Project layout

```
supabase/
  migrations/0001_gbds_schema.sql   tables, rules, security, functions
  migrations/0002_*.sql             homepage editor and previous approval schema
  migrations/0003_*.sql             owner sign-in and dashboard approvals
  seed_demo.sql                      made-up demo data (test projects only)
src/app/
  page.tsx, donate/, request/, track/   public website
  login/, auth/, account/               sign-in, email links, password reset
  dashboard/                            team portal: requests, donors, donations, events,
                                        tasks, meetings, team, import
  actions/                              server actions (all writes go through these)
src/components/portal/               table, add/edit dialog, task board, sidebar
src/lib/entities.ts                  form fields per table: edit here to add a column to a form
scripts/backup.py                    Excel backup
```

**Adding a column later:** add it in Supabase (`alter table … add column …`), add a line for it in
`src/lib/entities.ts` so it appears in the add/edit form, and if it should show in a list, add a column in that page's `…View.tsx`.

## Before going live, check with the team

- The eligibility list on the homepage (age, weight, 90 days, tattoos) follows common guidance. Confirm it with your partner blood bank.
- Supabase's free plan can pause a project after a period of inactivity. Check the current free-plan terms and keep the portal in regular use, or upgrade.


## Upgrading an existing portal

1. Back up the database. Verify that Supabase Auth has **Confirm email** and **Secure email change** enabled before applying the migration. If confirmation was previously disabled, validate ownership of any existing accounts for the two owner addresses before proceeding.
2. If migration `0002` is already applied, run only `supabase/migrations/0003_portal_access_requests.sql` in the same Supabase project's SQL Editor.
3. Deploy the updated code with the existing Supabase environment variables. Confirm both owners can sign in, and check that an unapproved account stays on the waiting screen. Keep local `.env.local` when updating an existing checkout.

Only the verified accounts for `252370048@gift.edu.pk` and `singularitytabraizkhan@gmail.com` are portal Admins. They can sign in without a directory entry or separate approval. Existing active Coordinator and Viewer approvals are carried over. Other former admin accounts must request Coordinator access.

### Review team access

Team members create and verify an account, then sign in to submit a request. In **Dashboard → Access requests**, either owner can select **Approve as Coordinator**, **Decline**, or **Revoke access**. Approvals are tied to the user's account ID and current verified email and survive sign-out. Existing directory entries still apply their active or inactive status. Add a matching directory entry for anyone you need to assign tasks to or record as a participant.

In **Dashboard → Homepage image**, either owner can upload a JPEG, PNG or WebP up to 4 MB, add an image description, and publish or restore the default. The default campus photo is from [GIFT University](https://gift.edu.pk/images/banner-main-campus.jpg).
