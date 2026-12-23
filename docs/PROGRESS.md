# Wedoura frontend: progress

Update this file at the end of every session. Build order follows `docs/reference/brief.md`.

## Status by build step

| # | Step | Status |
|---|---|---|
| 1 | Foundations: scaffold, tokens, styleguide page, base components | ✅ Done (2026-11-14) |
| 2 | Navbar, mobile bar, footer | ✅ Done (2026-11-14) |
| 3 | Homepage | ✅ Done (2026-11-14) |
| 4 | Vendor profile | ✅ Done (2026-11-14) |
| 5 | Vendor listing | ✅ Done (2026-11-14) |
| 6 | Real weddings listing and story page | ✅ Done (2026-11-14) |
| 7 | Blogs, gallery, honeymoon, saved, simple pages | ✅ Done (2026-11-14) |
| 8 | Vendor signup, login and studio screens | ✅ Done (2026-11-14) |
| 9 | Venue profile with the 360-degree view | ✅ Done (2026-11-14; real imagery + linked tours 2026-11-19) |
| 10 | Polish pass: motion, speed, accessibility, small screens | ✅ Done (2026-11-14, see docs/AUDIT.md) |
| 11 | Scale (~200 vendors), mapping tests, SEO, full re-audit | ✅ Done (2026-11-16, see docs/AUDIT.md) |
| 12 | Portal ↔ profile field parity, seeded live vendor, profile + portal redesign | ✅ Done (2026-11-17, see docs/field-map.md, docs/screenshots/round-5) |
| 13 | Round 6: client design feedback (Cormorant/Jost, colour, magazine spacing, cards, hero video, partner band) | ✅ Done (2026-11-17, see docs/screenshots/round-6) |
| 14 | 360° photos everywhere + linked venue tours (detection, badges, sphere viewer, tour editor, real CC0 panoramas) | ✅ Done (2026-11-19, see docs/screenshots/360) |
| 15 | v2 session 0: extract the 13 references, tokens, public shell, data model, shared components | ✅ Done (2026-11-23) |
| 16 | v2 session 1: homepage and `/vendors` from the client references | ✅ Done (2026-11-23) |
| 17 | v2 session 2: vendor profile (`/vendors/[slug]`) from the client reference | ✅ Done (2026-11-23) |
| 18 | v2 session 2b: venue profile (`/venues/[slug]`) from the client reference | ✅ Done (2026-11-23) |
| 18b | Phase 3 frontend wiring: `/api/me/[...path]` BFF + remote vendor studio store (`listing`, `enquiries`, `photos`, `wedding-submissions`) | ✅ Done (2026-12-19) |
| 19 | v2 session 3: real-wedding story page (`/real-weddings/[slug]`) from the client reference | ✅ Done (2026-11-23) |
| 20 | v2 session 3b: remaining public pages restyled (listings, journal, saved, about, contact, legal, 404, Soulmates waiting list) | ✅ Done (2026-11-23) |
| 21 | v2 session 4: honeymoon landing, packages, stays from the client references | ✅ Done (2026-11-23) |
| 22 | v2 session 5: login, signup and couple account | ✅ Done (2026-11-23) |
| 23 | v2 session 6: vendor dashboard (`/vendor-studio`) | ✅ Done (2026-11-23) |
| 24 | v2 session 7: full audit (Soulmates create skipped) | ✅ Done (2026-11-23) |
| 25 | Vendor profile polish: hero, stories, founder, Book now + dashboard sync | ✅ Done (2026-11-24) |
| 26 | Soulmates product: landing, create flow, member hub, mock API | ✅ Done (2026-11-26) |
| 27 | Soulmates member area: intros, profile view, edit, settings | ✅ Done (2026-11-26) |

## Session log

### 2026-12-23 · Homepage cards match the client reference size

- Category tiles, popular vendor cards and the Wedding vendors / Soulmates / Honeymoon cards now use the homepage reference frame: side padding `clamp(1.25rem, 5vw, 5.5rem)` and no 1440px cap, so the photos grow with the screen. Journey photos use the reference `3/4.2` ratio. Category counts from the reference stay off.
- Checked locally at a wide desktop width and at 390px. The Photographers tab still filters the vendor row.
- Lint, typecheck, `npm run test` (101) and build pass.

### 2026-12-23 · Keep the five published vendors

- Live `/vendors` still lists WedmeStudio, Shradha Luthra, Vivek Krishnan, Wedding Bells Photography and WedStudio. No listing was unpublished. Altix Codeit stays off the site.
- Website code was not changed. Firebase rule files live in the API repo and are not deployed yet.
- After `LEGACY_API=off`, the old route `/vendors/vendor-list` returns 404. The Vercel vendors page still shows the same five listings.

### 2026-12-23 · Small audit items, batch 5d: infrastructure

- Couple account: a Google-only login (`hasPassword: false` from `GET /v1/me/couple`) sees a short note instead of Change password. Until the API is redeployed, a missing `hasPassword` still shows the form.
- Status table: the duplicate step 18 is now 18 and 18b.
- Contract: `CoupleMe` includes `hasPassword`.
- Lint, typecheck, `npm run test` (101) and build pass.
- `/account` still sends a signed-out visitor to `/login`. Google-only password copy was not checked in the browser: that needs a Google couple session and the redeployed API.

The small coding batches are finished. What still needs you is listed in the reply that closed this batch.

### 2026-12-23 · Small audit items, batch 5c: honeymoon, real weddings and Journal

- **Honeymoon pages:** empty destination and landing sections hide; "Best from" shows only when months exist; stay highlights link only to published stay pages; package copy says "Ways to take it"; landing copy says "Hand-picked stays"; success screens say the team or hotel will reply on WhatsApp, not that a confirmation arrives in minutes.
- **Sample forms:** `/api/enquiries` and `/api/planning-requests` no longer touch localStorage on the server. The browser stores the record after a `sample: true` reply. Destination planning sends plan-tray moments and an optional mood.
- **Hotel studio:** autosave errors from the API show on the matching hotel field (property type, rooms, getting there).
- **Journal:** with `API_URL` set and no Sanity, the Journal is empty. Sample articles stay in sample mode only. A missing date no longer crashes the page. Homepage Journal photos go through `<Photo>`. `.env.example` lists `SANITY_PROJECT_ID`, `SANITY_DATASET` and `SANITY_REVALIDATE_SECRET`.
- **Real weddings:** shortlist fetch failures stop the loading state; the sitemap pages stories 500 at a time; "Submit a wedding" goes to `/vendor-studio/weddings`; submission photos upload with empty alt text so publish still needs a real description.
- Until the live API is redeployed, a missing `GET /v1/honeymoon/stays` or `GET /v1/real-weddings/cities` no longer crashes `/honeymoon` or `/real-weddings` (those lists stay empty).
- Contract: Journal remote fallback, booking moments ≤ 20, real-wedding routes point at `/v1/real-weddings`.
- Lint, typecheck, `npm run test` (101) and build pass.

Next up: deploy the API, then the website and admin, then the remaining launch items that need you.

### 2026-12-22 · Small audit items, batch 5b: Soulmates

- **Introductions:** "For you" lists every introduction the member has not answered (not only the last seven days); a new "Waiting for their answer" section shows people they said yes to (the other side's "not for me" stays hidden). The team's introduction note is no longer sent to members. In sample mode a reply to someone who already said no is refused like on the API.
- **Undo on the profile page** works: after "Not for me" the page stays until the toast is closed, Undo puts the introduction back, closing the toast returns to Soulmates.
- **Activity dot** (`useSoulmatesActivityDot`, `markSoulmatesSeen`): new introductions or interest since the member last opened Soulmates.
- **Edit page** shows "Saved" (the message survives the form re-seeding), marks photos "In review" / "Not approved" with the team's reason, and shows why an identity document was not accepted.
- **Create form:** at least one photo is required to submit (the team can't verify without one); resuming a draft that has a usable document opens the review step; a rejected document asks for a new upload instead of saying "already on file".
- **Own preview** shows what an introduced member sees: approved photos only, the photo setting respected, and no "Verified" badge until the profile is verified.
- **Photo links** (1 hour) are reloaded after 45 minutes when the tab is in view or regains focus.
- Sample mode mirrors the API: submit needs a photo, a suspended profile can't be deleted.
- Shared types: `SoulmateIntroductions.waitingForThem`, `SoulmatePhoto.rejectReason`; `SoulmateMemberIntroduction.note` removed. Contract updated.
- Lint, typecheck, `npm run test` (101) and build pass.

Next up (batch 5c): honeymoon and real weddings small items.

### 2026-12-22 · Small audit items, batch 5a: vendor and couple screens

- **Vendor studio** loads the account and listing once per visit (it reloaded on every page change and could overwrite newer autosaved work), and shows "We couldn't load your profile" instead of an endless skeleton when the listing fails to load.
- **Enquiry drawer (vendor):** a failed status change or note save now says so.
- **Keep me signed in survives a password change:** sign-in routes set the session through `setSessionCookies` (src/lib/vendor-session.ts), which also remembers the choice in an httpOnly `wedoura_keep` cookie; `/api/auth/change-password` passes it to the API and keeps the cookie lifetime. Sign-out clears both.
- **Catalogue cache** (categories, cities) refreshes every 5 minutes instead of never.
- **Shortlist "Enquire with all":** when some vendors fail, the drawer says which ones and a retry sends only to those (no duplicates).
- **Profile enquiry form** checks the WhatsApp number like the API (10-digit Indian mobile) instead of accepting 8 digits.
- `/demo` is a 404 once the site runs on the API; duplicate `notFound` removed from the vendor page; the empty account WhatsApp row is hidden; by-slugs routes allow 300 slugs (the API shortlist limit); the shortlist drawer encodes slugs; moodboards copy no longer says "until accounts arrive"; placeholder social links removed (hidden until the client gives the real ones).
- Contract: forgot-password mail and the `keepSignedIn` change-password field.
- Lint, typecheck, `npm run test` (101) and build pass.

### 2026-12-22 · Audit fixes, batch 4: security

- **CI:** `.github/workflows/checks.yml` runs lint, typecheck, `npm run test` and build (sample data, no `API_URL`) on every push and pull request. It deploys nothing.
- Contract: couple Google sign-in's new `existing_login` error, and that Google replaces the unverified password of a website-made login (the couple can use "Forgot password"). The API change is in the server's `docs/build/PROGRESS.md`; the website already shows the API's message.
- No website code changed this batch; lint, typecheck, tests and build passed at the end of batch 3.

Next up: the remaining audit items are operations (see the server PROGRESS): finish and deploy the rules files, `LEGACY_API`, the test listing, staging, backups, error tracking, mail provider.

### 2026-12-22 · Audit fixes, batch 3: real weddings, Soulmates

- **Edit after "Edits requested".** `/vendor-studio/weddings` shows "Edit and send again" on a submission waiting for edits; the form opens filled in and sends it back for review (`updateWeddingSubmission` in src/lib/vendor-api.ts → `PATCH /v1/me/wedding-submissions/{id}` through the `/api/me` proxy; local mock does the same).
- **Story link for the vendor.** A published submission links to `/real-weddings/{storySlug}` (`WeddingSubmission.storySlug`, shared type).
- **Real weddings city filter** lists cities that have a story (`listWeddingCities` → `GET /v1/real-weddings/cities`), named through `listAllCities()`, so a story in a city with no published vendor is filterable and named.
- **No likes on stories (D-37).** The like button, `src/lib/wedding-likes.ts`, `src/lib/format-count.ts` and `RealWedding.likeCount` (and the invented sample counts) are gone. Cards keep save and share.
- **Soulmates WhatsApp.** The create form asks every member for the WhatsApp number to share after a match ("myself" included) and no longer copies the team-only mobile number into it.
- **Soulmates member home** keeps introductions and matches for paused, hidden and re-reviewed members (it showed them only when the status was exactly `live`).
- Contract: PATCH submission route, photo link rule, `storySlug`, `/real-weddings/cities`, no likes.
- Lint, typecheck, `npm run test` (101) and build pass.

Next up (batch 4): security code (mail redirect off in production, `trust proxy`, couple Google sign-in on someone else's password account, Firestore and Storage rules files, CI lint and test steps).

### 2026-12-22 · Audit fixes, batch 2: forms and vendor flows

- **Turnstile on every public form.** `src/lib/turnstile.ts` gets a fresh token per submission when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set (invisible; Cloudflare only shows a small box when it needs a click). `postForm` (src/lib/forms-client.ts) adds it as `turnstileToken`, so enquiries, planning, honeymoon and newsletter forms all carry it. Without the key nothing changes. Set the key on the website and `TURNSTILE_SECRET` on the API together.
- **Shortlist cleared on sign-out.** `coupleLogout` empties the device shortlist (`clearSaved` in src/lib/saved.ts) for a live couple account, whose list is kept on the account. Before, the next person to sign in on that device had it merged into theirs. The local demo keeps its list.
- **Vendor "Continue with Google"** on the live site. `/vendor/login` reads the same Google client ID as the couple login; `vendorGoogleRemote` → `/api/auth/vendor/google` → `POST /v1/auth/vendor/google`. It only signs in an existing vendor account with that email.
- **Invited vendors can finish.** An applied account with no identity document (made by the team's invite) sees "Upload your ID to finish your application" with the ID form (type not locked) instead of "under review". It posts to the same `/api/me/identity-document` with `consentAt`.
- **No placeholder WhatsApp number.** The couple and vendor login footers use `HELP_LINK` (src/lib/site-config.ts): WhatsApp when `SITE_WHATSAPP` is filled in, otherwise "Email us" to `SITE_EMAIL`.
- Vendor sign-up copy no longer promises budgets "straight to your WhatsApp"; it says what happens (email and dashboard).
- Contract: vendor Google, the invited-vendor document upload, Turnstile and the "saved means ok" rule in `docs/api-contract.md`. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` added to `.env.example`.
- Lint, typecheck, `npm run test` (101) and build pass.

Next up (batch 3): real weddings (edit after "Edits requested", story link for the vendor, story-cities filter, remove likes, photo checks, clean-up script, sample flag) and the Soulmates medium bugs.

### 2026-12-22 · Audit fixes, batch 1: clearing optional fields; honeymoon fixes

- **Optional fields can be cleared.** JSON drops `undefined`, so emptying a field used to keep the old value on the server. `listingPatchPayload` (src/lib/remote-vendor-store.ts) now sends `null` for emptied top-level listing fields (team, years, travels, starting price, founder, interview, cover, about photo, avatar, venue, travel, availability) and `""` for emptied contact fields. Enquiry notes send `""` when cleared; Soulmates sends `""` for an emptied community, income band and preferences note. Tests in `tests/lib/listing-patch.test.ts`.
- **Stays list in one call.** `listStays` on the live API reads `GET /v1/honeymoon/stays` (`remoteListStays`) instead of loading every hotel's profile one by one. The stay page (`/honeymoon/stays/[slug]`) is `force-dynamic` and prerenders nothing on the live API, so a newly published hotel works straight away.
- **Booking details reach the vendor.** `normalizeInquiry` keeps the `booking` block; the dashboard enquiry drawer shows check-in, check-out or arrival, guests, room, moments and requests (`bookingLines` in src/lib/inquiry.ts).
- **Agency details on the profile.** A travel agency's destinations and registrations show in the About section when filled in.
- Contract: `GET /honeymoon/stays` added to `docs/api-contract.md`.
- The API changes this needs (stays route, `partner` on enquiries) are in the server's `docs/build/PROGRESS.md`. **Deploy the API before the website**, because the website now calls `/v1/honeymoon/stays`.
- Lint, typecheck, `npm run test` (101) and build pass.

Next up (batch 2): duplicate enquiries when mail fails; enquiry email for a vendor without a public email; the Turnstile widget; clearing the shortlist on logout; contact messages labelled "planning"; vendor Google sign-in; invited vendors' dead end; "Request changes" state; emails on suspend, unpublish and request-changes; the placeholder WhatsApp number.

### 2026-12-22 · Full audit, then the six must-fix bugs

A full audit of the website, admin and API (live API checked read-only) found about 20 real bugs. This session fixed the most serious ones:

- **Soulmates create page no longer wipes a profile.** `/soulmates/create` only opens a draft or a "changes requested" profile. Any other profile (in review, live, paused, hidden, rejected, suspended) sends the member to `/soulmates/me`, both on load and again before the first save (for someone who signs in during the flow). Before, it started empty and the first save replaced the profile and deleted its photos.
- **Homepage real weddings use each story's own cover.** `HomeWeddings` dropped the fixed reference images (`FEATURED_COVERS`, `STRIP_IMAGES`) and renders `story.cover` through `<Photo>`. The six-up strip shows only real stories and is hidden when there are none.
- **The shortlist drawer on `/vendors` no longer fetches in a loop.** `useSavedVendors` / `useSavedStories` (src/lib/saved.ts) return memoised lists, so effects that depend on them run once per change. An empty shortlist now says so instead of "Loading…".
- **Live vendor login no longer signs into the demo account.** `VendorLoginClient` dropped the extra `login(DEMO_EMAIL, …)` after a real sign-in. The live studio reads everything from the API; local demo logins are unchanged.
- The server side of this session (planning cities from the catalogue; no Soulmates match with a hidden or suspended member) is in the server's `docs/build/PROGRESS.md`.
- Lint, typecheck, `npm run test` (98) and build pass.

Next up, from the audit: optional fields that can't be cleared (vendor dashboard, Soulmates, enquiry notes); the honeymoon fixes (package nights, half-filled rows, stay page `force-dynamic`, showing booking and agency details); vendor "Continue with Google"; clearing the shortlist on logout; the Turnstile token.

### 2026-12-22 · Soulmates, part 3: member pages on the API

- **API mode.** When a couple is signed in through the API, every Soulmates member call goes to `/api/soulmates/*` (new route: forwards GET/POST/PUT/PATCH/DELETE to `/v1/soulmates/*` with the session cookie). `src/lib/soulmates-api.ts` keeps its function names and holds the member's profile, introductions and blocks in memory. `SoulmatesAuthGate` waits for the first load and shows "Try again" if it fails. Local mode still uses the browser mock, and the demo login `soulmates@gmail.com` / `123456` still works there.
- **Member-safe views.** Introductions and other members' profiles are now `SoulmateMemberIntroduction` / `SoulmateMemberProfile` in both modes (the mock builds them with the server's rules). `IntroductionCard`, `SoulmateProfileView`, the profile page and the settings blocks list no longer see anyone else's last name, date of birth, organisation, phone or document. WhatsApp is shown only after a mutual match and is the creator's number, never the team-only phone. Photos appear only when the server sends them. The own preview uses `ownPreviewProfile`.
- **Uploads.** New photos are checked in the browser (JPG/PNG/WebP, 15 MB, 800 px). On the live site they stay in the form until the profile is saved; the save then removes deleted photos, uploads new ones (signed upload, then `POST me/photos`), sets the order, and uploads a new ID (`/api/uploads/identity` tokens, then `POST me/identity-document`). So a verified profile goes back to review only after the member confirms on the edit page. A retried save never uploads the same photo twice. The create form no longer moves to the next step when a save fails, and shows the error above the buttons.
- **Edit page.** Photo tiles show the photo. Saving a "changes requested" profile sends it back to the team. On the live site the server keeps the terms agreed the first time, so there is no need to tick them again.
- **Accounts.** New accounts need 8 or more characters (D-19); local demo logins keep `123456`. The create form's account step signs in, or creates the account when the email has none. "Continue with Google" there is the real Google button on the live site (shown when the Google client id is configured).
- **robots.txt** disallows `/soulmates/me`, `/soulmates/profile/` and `/soulmates/create`.
- `docs/api-contract.md` Soulmates section updated (website function table; submit accepts earlier terms).
- Lint, typecheck, `npm run test` (98) and build pass.

Next up: Soulmates part 4 (admin pages, dashboard and badges on the API), then RW-07.

### 2026-12-22 · Soulmates backend, part 1 (member side)

- The API now has the Soulmates member endpoints (`/v1/soulmates/*`); see `docs/api-contract.md`, Soulmates section. The website still uses the browser mock until part 3.
- New types for what the backend sends about another member: `SoulmateMemberProfile`, `SoulmateMemberIntroduction`, `SoulmateIntroductions`, `SoulmateBlockedMember`. The member pages will move to them in part 3, so other members' private fields never reach the browser.
- Typecheck and lint pass.

Next up: Soulmates part 2 (admin endpoints), part 3 (website member pages on the API), part 4 (admin pages on the API).

### 2026-12-22 · Honeymoon booking and plan forms reach the backend; honeymoon sitemap dates (HNY-10–12)

- Stay and package "Request to book" now send the booking as structured fields (`booking: InquiryBooking` on the enquiry: dates, guests, room, moments, special requests) as well as in the message. Special requests are capped at 1,000 characters. New type `InquiryBooking`; `Inquiry.booking?` and `PlanningRequest.moments?` added (admin `shared.ts` matches).
- The plan form on each destination page (`HoneymoonPlanForm`) now sends a planning request with source "honeymoon" (before, it only showed a message). The partner's name joins the name; destination, nights and the message go in the note; travel month is a month picker so it arrives as YYYY-MM.
- Fixed: in local mode (no `API_URL`) every planning form returned an error because `/api/planning-requests` called a `"use client"` module from the server. `journey-api.ts` is now a plain module. The live site was not affected.
- Sitemap: destinations and packages get `lastModified` from the new `GET /v1/sitemap/honeymoon` (`listHoneymoonSitemap()` in `api.ts`; empty lists if the API fails, local mode has no dates). Stays use their vendor's date.
- `docs/api-contract.md`: enquiry `booking` rules, honeymoon mood rule, sitemap endpoint.
- Checked at 390px on `/honeymoon/goa` against a local production build: the form sends the expected body and shows the thank-you state, no horizontal overflow.
- Lint, typecheck, 98 tests and the build pass.

Next up: Soulmates (SOUL-01–16, ADM-22), then RW-07.

### 2026-12-22 · Hotel and agency honeymoon details in the dashboard (HNY-06–09)

- New screen `/vendor-studio/profile/honeymoon` ("Honeymoon details" in the Profile sections, shown only for the `hotels` and `travel-agencies` categories). Hotels edit property type, official star rating (D-42), overview headline, moods, rooms (with a photo picked from their uploads), meal plans, honeymoon touches, policies, dining, evening note and getting there, plus their own experiences (name, description, price or included). Agencies edit destinations and registrations. Other categories see a note pointing to Business details.
- Fields in `src/components/studio/TravelFields.tsx`; saves go through `updateMyListing` (autosave) like every other profile screen. The mood list moved to `src/lib/honeymoon-moods.ts` so the dashboard and `api.ts` share it.
- The API now checks these fields on save and returns them field by field (server `travel-profile.ts`); rules are in `docs/api-contract.md` under `PATCH /v1/me/listing`.
- Checked in the browser at 390px in demo mode: existing details load into every field, adding a room autosaves, no horizontal overflow. The local mock store keeps a trimmed copy of each sample listing without `travel`, so the demo hotel's screen starts empty.
- Agency destinations and registrations are saved but not yet shown on any public page.
- Lint, typecheck, 97 tests and the build pass.

### 2026-12-22 · Honeymoon content from the backend (HNY-01–05, part 1)

- Destinations, experiences and packages now come from the API when `API_URL` is set (`remoteListDestinations`, `remoteGetDestination`, `remoteListExperiences`, `remoteGetExperience`, `remoteListPackages`, `remoteGetPackage` in `src/lib/api-remote.ts`, switched in `api.ts`). They will be written in wedoura-admin (decision D-40); the admin screens are part 2.
- The six destinations, six experiences and four packages are seeded into the backend as `sample: true` content with their photos in the media bucket, so the pages look exactly as before. `scripts/export-editorial-samples.ts` now also writes the server's `honeymoon-sample-data.json` (a stay's built-in `photoId` is exported as its full `photo`).
- `PackageStayHighlight` gains optional `photo` (an uploaded photo; wins over `photoId`). The package page uses it.
- `/honeymoon/[slug]` is now `force-dynamic`; it and `/honeymoon/packages/[slug]` skip build-time params on the live site.
- Checked against a local API: `/honeymoon`, destination pages, `/honeymoon/packages` (also `?mood=Beach`) and package pages render text identical to the live site, photos load, unknown slugs 404.
- Lint, typecheck, 97 tests and the build pass.
- Deploy order: redeploy the API first, then push this.

- Part 2 (same day): the admin panel now edits, publishes and deletes destinations, experiences and packages (`/honeymoon` in wedoura-admin, `/v1/admin/honeymoon` in the API). No website change was needed; published edits show within seconds.

Next up: check that the honeymoon booking and plan forms send every field (HNY-10/11), HNY-12 (sitemap), then Soulmates.

### 2026-12-21 · Real weddings from the admin panel; Journal in Sanity (F-12, RW-01–06, JRN-01–04, SHR-14)

- Real wedding stories are written in wedoura-admin and served by the API (`GET /v1/real-weddings`, `/styles`, `/{slug}`) in the `RealWedding` shape, so the story page is unchanged. `api.ts` reads them through `remoteListWeddings` / `remoteGetWedding` / `remoteListWeddingStyles` (`src/lib/api-remote.ts`) when `API_URL` is set; sample stories otherwise. `/real-weddings/[slug]` skips build-time params on the live site (rendered per request).
- The Journal stays in Sanity: standalone studio in `studio/` (Sanity 7, own `package.json`, excluded from the website's tsconfig, ESLint and git build output) with the `article` schema; `src/lib/sanity.ts` + `src/lib/sanity-content.ts` read published articles from the public CDN (no token, no new dependency) when `SANITY_PROJECT_ID` is set. `POST /api/revalidate/sanity` (Bearer `SANITY_REVALIDATE_SECRET`) clears the `sanity` cache tag for the publish webhook.
- `BlogPost.author` (optional) is shown in the article meta line. Story like counts are hidden at 0.
- Tests: `tests/lib/sanity-content.test.ts` (photo and article mapping, published-only paged query). Lint, typecheck, 97 tests, the website build and the studio build pass.
- Left: RW-07 (convert the old `real_weddings`).

### 2026-12-21 · Sample stories and articles served from the backend

- The live site looked empty once stories came from the API and articles from Sanity. The same six sample stories and six articles are now backend content, so the pages look exactly as before and the team can edit or delete them: stories in wedoura-admin (`web_stories`, `sample: true`, photos and clips in the media bucket), articles in the Sanity studio (ids `sample-article-<slug>`).
- `scripts/export-editorial-samples.ts` (`npx tsx scripts/export-editorial-samples.ts`) writes the server's `stories-sample-data.json` and `studio/.sample-import/articles.ndjson` (git-ignored; imported with `npx sanity dataset import … --dataset production --missing`). Chapters with plain photos are exported as captionless figures, which the story page already renders the same way.
- Story like counts start at 0 from the API (the sample totals were invented), so the number is hidden until people like a story.
- Fix: `/blogs/[slug]` is now `force-dynamic` and skips build-time params when Sanity is set (`articlesFromCms()` in api.ts), like the other live-data pages. A build made while Sanity was empty returned 500 for every article.
- Lint, typecheck, 97 tests and the build pass.

Next up: the honeymoon backend, then Soulmates.

### 2026-12-21 · Couple accounts on the live site (COUP-01 to COUP-12)

- `/login` (couple) takes a `remote` prop. Live mode signs in and signs up through `/api/auth/couple/sign-in|sign-up` (new `src/lib/couple-session-route.ts`), which store the shared httpOnly session cookie; the browser keeps only a display copy of the account (`remote: true`). "No account with this email" offers to create one; a vendor email points to vendor sign-in. Forgot password uses the shared reset email. Sample mode keeps the demo login (couple@gmail.com / 123456).
- New accounts go to onboarding (names, wedding month, city, terms); errors from the API are shown on the onboarding card.
- Shortlist (D-07): the browser shortlist is merged into the account on sign-in, and each heart toggle is saved to the account (`src/lib/saved.ts`).
- Enquiries sent while signed in are linked to the couple (`/api/enquiries` forwards the session).
- Account page (`AccountSpace`): live mode refreshes the account, lists the couple's own enquiries with the date sent and status, shows Details save errors, and adds Change password and Delete account (type DELETE). The Alerts tab and the notifications card are hidden on the live site (D-23).
- "Continue with Google" (COUP-03): `/login` reads the public client ID from `GET /v1/auth/couple/google-config` (server-side, `coupleGoogleClientId`) and renders Google's own button (`GoogleSignInButton`, Google Identity Services, popup). The credential goes to `/api/auth/couple/google`, which sets the session cookie; then the shortlist merge and onboarding run as for email sign-in. With no client ID or the API unreachable the button is hidden. `/login` now renders per request. The vendor login keeps the demo button in sample mode and none on the live site.
- Lint, typecheck, 92 tests and the build pass. API: needs a Cloud Run redeploy.

Admin Customers (ADM-17) is connected in wedoura-admin. Next up: real weddings and Journal in Sanity, the honeymoon backend, then Soulmates.

### 2026-12-21 · Live-site quick fixes (audit step 1)

- **Honeymoon plan form** (`HoneymoonLandingPlanForm`): now posts to `/api/planning-requests` with
  `source: "honeymoon"` (travel month, mood, budget, chosen moments). Before, it only saved in the browser.
- **Package booking** (`PackageBooking`): an enquiry to the agency through `/api/enquiries` when the package has a
  published agency, otherwise a `honeymoon_package` planning request to the Wedoura team (D-43). The made-up
  `"wedoura-journeys"` fallback and the `guests: 2` value (not a valid guest band) are gone; guests go in the message.
- **Stay booking** (`StayBooking`): a real enquiry to the hotel through `/api/enquiries` (adults stay in the message).
- **Contact form** (`ContactForm`): sends a `contact` planning request (name, email, message) with busy and
  error states. Before, it sent nothing.
- **No sample vendors on the live site** (`api.ts`, live mode): the gallery is built from published vendors'
  photos; honeymoon stays are published Hotels-category vendors with honeymoon details (section hidden when none);
  real-wedding credit links and package agency links are checked against the API. `/styleguide` reads the
  bundled placeholder photos through the new `listStyleguidePhotos()`.
- **Vendor Settings → Identity**: on the live site it shows the real document type and status from `/auth/me`
  (it always said "No identity document on file yet"). Account WhatsApp shows "—" when unknown.
- **Vendor Settings → Password** (live site only): new `ChangePasswordCard` → `/api/auth/change-password` →
  `POST /v1/auth/change-password`; the route swaps in the fresh session cookie so the vendor stays signed in.
- **Real-wedding photos** (studio → Real weddings): upload up to 24 photos with a submission (signed uploads in
  live mode, local processing in sample mode). `WeddingSubmission.photos` added to `types.ts`.
- `docs/api-contract.md`: planning-request sources, change-password row, submission photo flow.
- Lint, typecheck, tests (92/92) and build pass. Needs the API redeployed (planning sources, change password).

### 2026-12-21 · Vendor cards never blank

- `listing-view.ts` `cardPhotosFor` (and the API's `listing-mapper.ts`): a vendor with no highlights gets the cover
  then portfolio photos (max 7, no 360°) as card photos. Fixes the blank home tile for vendors who set a cover but
  starred nothing. Vendor cards have no hover video; hover cycles the card photos (unchanged).
- `docs/api-contract.md` note added. Lint, typecheck, tests (92/92) and build pass.

### 2026-12-21 · Any photo size; manual 360° for roughly 2:1 photos

- Client decision: no minimum photo size (the 800px floor is gone) and no 4000px floor for 360° photos.
- `panorama.ts`: new `canBe360` (2:1 within 10%, i.e. 1.8:1 to 2.2:1). The studio's 360° button marks any such photo;
  other shapes get a note explaining that only a 2:1 panorama works in the viewer. Auto-detection (2:1 ±1% or
  GPano) is unchanged.
- `upload.ts` (and the API's `image-processor.ts`): roughly 2:1 photos keep up to 4096px so they stay sharp if marked
  360° later. Upload hint copy updated. 360 viewer untouched.
- `docs/api-contract.md` updated. Lint, typecheck, tests (92/92) and build pass.

### 2026-12-21 · Home: bigger vendor tiles, full-bleed planning band

- `HomeVendors`: the grid leaves the 1360px container for the home side frame (`max-w-[90rem]`,
  `px-[clamp(1.25rem,5vw,5.5rem)]`, column gap `clamp(1rem,1.8vw,1.75rem)`), like the reference `.vgrid`, so the
  4/5 tiles are larger (≈295px instead of 263px at a 1024px window). `sizes` updated.
- `HomePlan`: no side margins and no gap between photo and form on desktop (reference `.plan{margin:0;gap:0}`);
  photo min-height 900px.
- Lint, typecheck, tests (91/91) and build pass.

### 2026-12-21 · Approval puts the vendor live

- The API now publishes a vendor's listing the moment the admin approves the account, complete or not, and the
  public index no longer hides listings without a cover photo.
- Studio: the Publish button (Profile → Business) is no longer locked behind the checklist; the checklist stays
  as guidance ("A complete profile gets more enquiries"). The overview shows "Publish profile" for any listing
  that is not live. Draft / in-review status text updated.
- `demoApprove` (local `/demo` stand-in) creates a published listing, or publishes an existing draft.
- `docs/api-contract.md`: lifecycle and `/me/listing/publish` row updated (no checklist requirement).
- Lint, typecheck, tests (91/91) and build pass.

### 2026-12-21 · Approved vendors publish and edit without review

- Profile → Business: "Submit for review" is now "Publish profile" (enabled when the checklist is complete,
  calls `publishMyListing()` → `POST /api/me/listing/publish`). Once live, the card says changes appear
  straight away and links to the public profile. Overview button and status texts updated to match.
- `updateMyListing` (sample mode too) no longer holds new photos, films or interview edits as pending;
  the interview "In review" badge and the media "Pending" tags are gone.
- "Also serves": type several cities separated by commas; chips show city names, saved as slugs. Unknown
  cities are created by the API. The base city select keeps a city that is missing from the list.
- `docs/api-contract.md` lifecycle and `/me/listing` rows updated.
- Films: `parseVideoLink` (website and API kept identical) now also accepts YouTube `live/` and
  `youtube-nocookie` links, Vimeo channel/group links and unlisted Vimeo links (privacy hash kept). The film
  drawer explains that films are links (not uploads), clears its error once the link is valid, and says
  exactly what to paste.
- Studio sidebar: `html { zoom: 0.9 }` also shrinks `100dvh`, so the sidebar stopped at 90% of the window
  and "Log out" floated above a gap. The zoom is now `--page-zoom` in `globals.css` and the studio uses
  `--studio-vh: calc(100dvh / var(--page-zoom))`, so the sidebar fills the window and Log out sits at the
  bottom (checked in the browser).
- `/vendors`: the "What do you need?" panel was anchored to the narrow first cell of the search bar, so its
  four columns were crushed with a scrollbar; the cell is now `position: static` (`.dd-cat`) so the panel
  spans the full search bar. The category tiles show every category (count, or "None listed yet") instead
  of only those with vendors plus an "All categories" box; desktop gets ←/→ buttons because the rail hides
  its scrollbar. Filter chips still list only categories with vendors.
- Lint, typecheck, 91 tests and build pass.

### 2026-12-21 · Vendor sign-up fixes, samples removed, Mumbai region

- `VendorSignupForm`: a successful remote application now goes straight to `/vendor-studio` (the vendor is
  already signed in, so it shows "Application received"). "Go to vendor login" link now shows on the Contact
  step next to the "email already exists" error. "See a sample" now links to `/vendors` (the sample vendors
  were removed from the live database).
- The API now lets an old-app Firebase login apply with the same password (D-20); a wrong password comes back as
  a `password` field error on the Contact step.
- `vercel.json`: functions pinned to `bom1` (Mumbai, next to the API) instead of `iad1`.
- Lint, typecheck, 91 tests and build pass.

### 2026-12-19 · Phase 3 vendor studio full coverage audit, fixes & E2E (Flows A–I)

- Audited every `/vendor-studio` page and editor against the live Nest API and fixed bugs uncovered during audit and real-browser E2E testing (`BUG-09`–`BUG-17`):
  - Added `/api/catalogue` BFF route for Business studio category/city dropdowns (`BUG-10`) and fixed empty-array cache poisoning in `src/lib/api-remote.ts` (`BUG-11`).
  - Surfaced `listing.reviewNote` on Overview and Business screens when `changes_requested`, and wired `useMyOverview()` (`GET /api/me/overview`) refreshed on enquiry status changes (`BUG-12`).
  - Switched remote listing photo uploads in `src/lib/remote-vendor-store.ts` to `XMLHttpRequest` with live `xhr.upload.onprogress`, enforced 100-photo (`PhotoManager.tsx`) and 10-film (`media/page.tsx`) UI caps, and added `onUploaded` on `PhotoManager.tsx` to prevent batch-upload `PATCH` races (`BUG-13`).
  - Added 409 version-conflict banner + `"Reload latest"` action (`reloadMyListing()`, `listingRef`, `StudioSaveBar`) (`BUG-14`).
  - Added `edits_requested` status + `adminNote` display on `/vendor-studio/weddings` and in `src/data/types.ts` (`BUG-15`).
  - Guarded `FilmPreview.tsx`, `Photo.tsx`, and `PhotoViewer.tsx` against missing `previewSrc` or empty `blurDataURL` on auto-generated YouTube posters (`BUG-16`).
  - Added `export const dynamic = "force-dynamic"` to `/vendors/[slug]/[city]`, `/real-weddings/[slug]`, `/list-your-business`, `/moodboards`, and `/honeymoon/packages/[slug]` so `no-store` remote API calls never trigger `Page changed from static to dynamic at runtime` (`BUG-17`).
- Full E2E suite in `../wedoura/server/e2e/` passed **9/9 flows (51/51 steps, 0 API errors, 0 browser console errors)** including Flow H (complete vendor studio journey + 360° viewer + moderation + enquiry + real wedding + 409 conflict) and Flow I (imported vendor studio copy).
- `npm run lint`, `npm run typecheck`, `npm run test` (12 files / 91 tests), and `npm run build` all pass.

### 2026-12-18 · Custom Base City on `/list-your-business`

- Added `"Other — write your city"` to the Base City dropdown in `src/components/profile/VendorSignupForm.tsx`, revealing a `Your city` text input (`#su-custom-city`) that updates the live preview card and submits the typed city.
- Updated server application validation (`application-validation.ts`) and submission (`applications.service.ts`) so custom city names are accepted, slugified, and saved into `web_cities` (without a cover photo) alongside the application.
- Lint and typecheck pass in `wedoura-website`; `application-validation.spec.ts` (14/14) and `npm run build` pass in `server`.

### 2026-12-18 · Full-stack E2E pass (Phases 1 & 2)

- Fixed `AccountSpace.tsx` unmount fetch abort/catch (`BUG-03`), `backendGetSoft` 429 soft-fail (`BUG-04`), and stale-cache issue on live vendor unpublish/republish and Wedoura pick (`BUG-07`: `cache: "no-store"` in `src/lib/backend.ts` + `export const dynamic = "force-dynamic"` on `/`, `/vendors/[slug]`, and `/venues/[slug]`).
- Full Playwright E2E suite in `../wedoura/server/e2e/run-all.mjs` passed 7/7 flows (38/38 steps, 0 API errors); see `../wedoura/server/docs/test/E2E-REPORT.md`.
- `npm run lint`, `npm run typecheck`, `npm run test` (12 files / 91 tests), and `npm run build` all pass.

### 2026-12-17 · Vendor sign-in and application connected to Nest

- When `API_URL` is set, vendor sign-in, sign-out, forgot password, identity uploads and List your business go through Next route handlers. The API session lives in the httpOnly `wedoura_session` cookie; the browser never sees it. Sample mode is unchanged when `API_URL` is empty.
- Vendor login shows the API errors (including links for no account, couple account and old-app login). Continue with Google is hidden for vendors. After sign-in, `/api/auth/me` sends applied / rejected / suspended / document-rejected / approved vendors to the matching screen.
- Application uploads identity files to the private bucket with signed PUT links, shows progress and field errors, uses the server reference number, and signs the vendor in. “Exit without saving” replaces “Save & exit”.
- Signed-out visits to `/vendor-studio` redirect to `/vendor/login?next=…`. The approved dashboard still uses sample listing data until phase 3.
- Playwright: `npm run e2e:vendor-auth` (needs local API, website `API_URL`, and private-bucket CORS). Not run in this session.

### 2026-12-17 · Connected E2E proof

- Playwright suite `npm run e2e:connected` (devDependency). Tagline proof via `web:set-listing-tagline` (index refresh needs API restart or ≤2 min).
- Verified: Home, Find vendors filters/category×city, search, vendor+venue (360), shortlist by-slugs, sitemap, forms good/bad, 100 page loads no 429, forms burst hits 429, API-down no stack traces, empty `API_URL` sample mode.

### 2026-12-17 · Deploy prep: server key + soft API fetches

- `WEBSITE_SERVER_KEY` (server-only) sent as `X-Wedoura-Server` on every Nest call; never from the browser.
- GETs abort after 8s and soft-fail (empty lists) so a slow Cloud Run does not fail the Vercel build.
- `.env.example` documents `API_URL` + `WEBSITE_SERVER_KEY`.

### 2026-12-17 · Connect Home / Find vendors / profiles / forms to Nest `/v1`

- Server-only `API_URL` (`.env.local` / `.env.example`). Empty → sample data as before.
- `api.ts` switches home, search, categories/cities, vendor list/detail/similar/by-slugs/sitemap to Nest when set; `revalidate: 60` + tags `vendors`, `catalogue`. No demo overlay / DemoVendorCards / WEDOURA_SEED reads for those surfaces when remote.
- Forms: `/api/enquiries`, `/api/planning-requests`, `/api/newsletter` forward to Nest with visitor `X-Forwarded-For`; honeypot field on each form; field errors shown next to inputs.
- Frontend notes: Find Enquire source `listing`; unknown slug → 404; venue similar rail shown; planning cities from API + contract budget bands.
- Lint, typecheck, tests, build pass (with API running when `API_URL` is set).

### 2026-12-09 · Moodboards + real-wedding like/share

- Renamed user-facing “Saved” → **Moodboards**: `/moodboards` page, account menu, footer, mobile bottom bar; `/saved` redirects. Pin store key unchanged so existing device data stays.
- Real wedding cards: bookmark (moodboard) + **Like** with public `likeCount` (data + local toggle) + **Share** (WhatsApp and share/copy).
- `RealWedding.likeCount` on sample + seed data; lint/typecheck/tests/build pass.

### 2026-12-09 · Homepage hero match to client HTML

- Hero drifted from the extracted home reference: photo had side margins, first screen used a capped `min-height`, no settle zoom.
- Ported `.first` / `.hero` / `.heroimg` / `.below` into `src/styles/home-hero.css`: fixed `calc(100svh - 112px)` first screen, full-bleed photo (`margin: 0`), −46px search overlap, settle animation, mobile 4:5.
- Kept “Hand-picked vendors” (not “Verified reviews”) per BUILD-PLAN.
- Lint, typecheck, tests and build pass.

### 2026-12-09 · Vendor profile right-side gap

- Cause: trust cells were `flex: 0 0 12.5rem` × 8 (= 1600px). Flex ancestors default to `min-width: auto`, so the strip widened `<html>` past the viewport and left a cream gap on the right (Inquire looked inset / clipped).
- Fix: trust cells `flex: 1 0 9rem` (fill on desktop, scroll only when needed); `contain: inline-size` + `min-width: 0` on `.vp` / site flex shells; mast grid restored to client HTML `1fr auto 1fr` with Inquire `justify-self: end`.
- Lint, typecheck, tests and build pass.

### 2026-12-09 · Vendor profile mast / trust / chipnav spacing

- Inquire + Share no longer crushed by the wide title: mast sides are absolutely positioned; Inquire stays one italic line; Share is icon + label in a row.
- Trust strip scrolls horizontally with wider cells instead of packing eight columns.
- Chip nav gap and padding increased so section labels are not jammed together.
- Lint, typecheck and vendor-profile tests pass.

### 2026-12-09 · Real wedding story match to Joanna & Matt HTML

- Confirmed reference is `docs/reference/client-v2/real-wedding.html` (same bytes as the Downloads Joanna-and-Matt file).
- `/real-weddings/goa-beach-wedding`: ivory title + full-viewport hero photo (object-position from reference), credit strip, chapter spy nav, intro + glance, Roman chapters with pair/mosaic/petals layouts, pull quote with gold *emphasis*, palette note, details panel (intro only in the facts column), night video clips, credits, get-the-look, all-photographs film strip + lightbox, submit CTA.
- Data: hero/credit/look focal points, palette blurb, get-the-look links to bridal-wear / groom-wear.
- Lint, typecheck, tests and build pass.

### 2026-12-09 · Vendor profile redesign (Wedding Bells HTML)

- Re-extracted `docs/reference/client-v2/vendor-profile.html`.
- `/vendors/[slug]`: mast + hero cover, trust strip from real listing fields only (no invented ratings / write-a-review), ivory chip nav, portfolio carousel, stories, kind words, about, voices, founder, pricing, films, FAQ, inquire.
- All sections still driven by `VendorDetail` / portal data; empty sections hide.
- 360°: portfolio photos marked `equirectangular` in Photos & videos open in PhotoViewer → PhotoSphere (auto-rotate, zoom, fullscreen). Venue tours still use `VenueTour` / `PanoViewer`.
- No new portal fields required — existing studio screens already cover the content.
- Lint, typecheck and build pass.

### 2026-12-09 · Honeymoon package detail UI

- Re-extracted `docs/reference/client-v2/honeymoon-package.html` (Bali package) for layout truth.
- Package page: full-viewport hero, ivory sticky `.snav`, route timeline, quote, included header, FAQ wrap, mobile request bar.
- Kept “Request to book” (no payment). Enriched Rajasthan / Bali sample content so sparse packages don’t look broken.
- Lint, typecheck and build pass.

### 2026-12-09 · Honeymoon landing match to client HTML

- Re-extracted `docs/reference/client-v2/honeymoon.html` from the client’s latest Honeymoon final file.
- **Hero:** “Quiet escapes, planned by people who care”; first-screen flex photo from `/ref/honeymoon`; search + trust row.
- **Sections copy/layout:** moods, hotels, film, statement, packages, moments, three easy steps, destinations, free planning form, join band — aligned to the HTML wording and images.
- No invented “verified” claims; trust line uses “Trusted travel agencies”.
- Lint, typecheck and build pass.

### 2026-12-09 · Homepage visual match to client HTML

- Re-extracted `docs/reference/client-v2/home.html` from the client’s latest Homepagefinal file (no top banner strip).
- **Hero:** centred eyebrow + headline, first-screen flex photo (`/ref/home/image-12.webp`), search overlapping the image.
- **Nav:** Find vendors · How it works · Soulmates · Honeymoon | Real weddings · Journal | Free planning help. List your business stays in mobile/footer.
- **Real weddings:** larger 4:5 cards + six-up strip using the HTML image set; Bodoni/EB Garamond sizing closer to the reference.
- **Planning help:** full-bleed split with henna image; underline-only form fields matching the HTML.
- Lint, typecheck and build pass.

### 2026-11-26 · Soulmates member area

Done:
- `/soulmates/me` status card (draft → suspended), this week’s intros, interested-in-you, mutual, quick links.
- `/soulmates/profile/[id]` introduced-only view; photos/contact/income rules; Interested / Not for me + undo toast; Report + Block.
- `/soulmates/me/profile` preview; `/soulmates/me/edit` seven sections + sticky save + re-review warning; `/soulmates/me/settings` privacy, visibility, blocks, DELETE confirm.
- Header/mobile/account menus: Soulmates link with activity dot.
- API: intro views, undo, settings patch, update with review, unblock, activity seen.
- Verification: lint, typecheck, production build.

Routes to check:
- `/login?next=/soulmates/me` as soulmates@gmail.com / 123456
- `/soulmates/me`, `/soulmates/profile/{id}`, `/soulmates/me/edit`, `/soulmates/me/settings`

Next up:
- Visual QA; admin Soulmates tooling later.

### 2026-11-26 · Soulmates product (replace waiting list)

Done:
- BUILD-PLAN §4 Soulmates decision → **build** (curated introductions; no gallery/browse; email/Google auth; ID upload not OTP).
- Types: `SoulmateProfile`, `Introduction`, `SoulmateReport`, `SoulmateBlock`, `SoulmateDocument`; keep legacy `SoulmatesWaitlist`.
- Mock API `src/lib/soulmates-api.ts` + store (`wedoura:soulmates-db`); photos/ID blobs in IndexedDB. Demo `soulmates@gmail.com` / `123456` (live profile, pending + mutual intros).
- `/soulmates` landing (indexable): hero, how it works, private by design, family-created, FAQ, CTA. Waiting-list form removed.
- `/soulmates/create` (noindex): reference 7-step flow + thank-you; account fields when signed out; ages 21/18; phone + identity document instead of OTP; Save & exit → `/soulmates/me`.
- `/soulmates/me` (noindex): status, visibility, delete, introductions + respond.
- Login `?next=` support; demo hint includes Soulmates account.
- Verification: lint, typecheck, production build.

Routes to check:
- `/soulmates`, `/soulmates/create`, `/soulmates/me`
- Login with `soulmates@gmail.com` / `123456`

Next up:
- Visual QA vs create-profile reference; admin review tooling later.

### 2026-11-26 · Homepage: Real weddings + Popular vendors save

Done:
- Real weddings section rebuilt from home reference: two 4:5 story cards (eyebrow, couple heading, excerpt, credit line, Read the story) plus a 6-up cover strip.
- Popular vendor tiles: corner Save control (shortlist store), gold From ₹…L row, underline category tabs, See all vendors.
- Announcement strip removed from the public header.
- Typecheck passes.

Routes to check:
- `/` Real weddings + Popular vendors

Next up:
- Visual QA vs home reference; vendors-list film-strip polish if needed.

### 2026-11-26 · Find Vendors final design (`vendors-final`)

Done:
- Extracted `docs/reference/client-v2/vendors-final.html` → `extracted/vendors-final/` + `public/ref/vendors-final/`.
- Rebuilt `/vendors` (and category/city listing variants) to match the reference: head/breadcrumb, What/Where/name search, category tiles with published counts, sticky filters (no Rating), results line + chips, list film-strip cards, 3-col grid, planning help after 3rd, show more (6), empty state, enquiry/shortlist drawers + tray, join band.
- Page-only components under `src/components/browse/vendors/`; shared homepage cards/SearchPill/JoinBand untouched. Data via `api.ts`; `VendorSummary` gains `stripPhotos`, `photoCount`, `yearsActive`.
- Verification: lint, typecheck, 90 tests, production build.

Routes to check:
- `/vendors` at 1440px and 390px (filters, sort, view, show more, enquire, shortlist)
- `/vendors?category=photography-films&city=jaipur` and a pinned `/vendors/.../...` pair

Next up:
- Visual QA against the reference; backend.

### 2026-11-25 · Vendor identity document at signup + Settings

Done:
- `VendorDocument` type (id, vendorId, type, files, status, consentAt, timestamps); linked on `VendorAccount` and `VendorApplication`. Mock metadata in localStorage; file blobs in IndexedDB (`document-store.ts` + `getDocumentObjectUrl`).
- `/list-your-business`: required “Verify your identity” step before review (Masked Aadhaar default, PAN, Voter ID, Passport, Driving licence; front + back for Aadhaar/Voter; JPG/PNG/PDF ≤5 MB; consent timestamp; review shows “Identity document: added” + file names only). No Aadhaar number field.
- Settings → Identity card: type, status, submitted date; Verified hides files; rejected shows reason + re-upload → `submitted`. Demo vendor@gmail.com gets an approved SAMPLE placeholder on login.
- `docs/api-contract.md`: multipart `POST /vendor-applications`, `GET/POST /vendor/me/documents`, private storage note.
- Verification: lint, typecheck, build.

Routes to check:
- `/list-your-business` (Identity step + review)
- `/vendor-studio/settings` (Identity card after vendor@gmail.com login)

Next up:
- Backend; admin review of documents.

### 2026-11-24 · Profile-sync QA, enquiries couple status, leftovers

Done:
- Browser QA: vendor@gmail.com dashboard ↔ public Aperture & Marigold (name, tagline, price, collection, FAQ, story, film) and venue overlay on Courtyard House; empty sections hide (registry + vitest).
- Check availability → Enquiries → status change; couple@gmail.com `/account?tab=enquiries` shows the same status (tab URL + mock-store refresh). Fixed leftover “Stage and quote” copy.
- Removed Calendar route and Leads redirect pages; renamed sidebar badge to `newEnquiries`. Overview numbers stay derived from inquiries.
- Tests: `tests/profile-sync-roundtrip.test.tsx` (business name, tagline, starting price, collection, FAQ, testimonial, caption/cover, story, film, empty-hide, venue, enquiry labels). Docs: `docs/v2/profile-sync.md` statuses OK / READ-ONLY / DERIVED only.
- Verification: lint, typecheck, tests, production build.

Routes to check:
- `/vendor-studio/profile/business`, `/vendor-studio/enquiries`, `/vendors/aperture-marigold`, `/venues/courtyard-house`, `/account?tab=enquiries`

Next up:
- Backend; optional form redesign.

### 2026-11-24 · Profile + Photos/videos editor redesign

Done:
- Profile split into sub-pages (`business`, `contact`, `about`, `pricing`, `faqs`, `kind-words`, `interview`, `venue`) with second-level nav (desktop tabs / mobile select), `SectionCard` (shown/hidden + See on profile ↗), and `RepeatableList` (drag, edit drawer, delete + undo) for collections, FAQs, testimonials, interview Q&A.
- Photos and videos: one portfolio grid with badges and hover/tap toolbar (highlight max 7, cover, 360° + shared viewer, caption drawer, delete), multi-select, upload progress, `n of 12` counter. Wedding stories as cards + drawer + `PhotoPickerModal`. Films as cards + modal with validated YouTube/Vimeo link, auto thumbnail, poster from photos only via modal. Album `featured` drives Inside the stories carousel.
- Registry, checklist, field-map, legacy redirects updated. Saves still via `updateMyListing` / autosave; pending media and interview review unchanged.
- Verification: lint, typecheck, 86 tests (incl. profile-sections + field-map), production build.

Routes to check:
- `/vendor-studio/profile/business` (and other profile sub-pages)
- `/vendor-studio/media`
- `/vendors/aperture-marigold` after edits

Next up:
- Backend; Real weddings screen polish if needed.

### 2026-11-24 · Enquiries replace Leads pipeline

Done:
- Inquiry model: status New / Replied / Booked / Closed (+ close reason), source, submitted fields, private notes, timestamps. Sample data + mock-store v3 migration. No stage / quote / Add lead.
- `/vendor-studio/enquiries`: status tabs with counts, search, desktop table + mobile cards, New bold + gold dot, detail drawer (WhatsApp / Call / Email, status actions, autosaved note). Opening New does not change status.
- Forms pass `source` (`vendor_profile`, `venue_profile`, `shortlist`, `package_book`). Overview + sidebar badge use the same Inquiry status counts. Couple account shows status only. `/leads` and `/inquiries` redirect.
- Docs: BUILD-PLAN §4, api-contract, PROGRESS. Verified: check-availability on Aperture & Marigold → Enquiries as New (“Test Couple”).
- Verification: lint, typecheck, 86 tests, production build.

Routes to check:
- `/vendors/aperture-marigold` (check availability)
- `/vendor-studio/enquiries`
- `/vendor-studio`
- `/account` (couple enquiries tab)

Next up:
- Backend; optional form redesign prompt 4.

### 2026-11-24 · Vendor dashboard redesign

Done:
- Shell: 248px white sidebar (wordmark, avatar+name, icon nav), 64px top bar (title, status, public link, save), content max 1200px / 32px pad; drawer under 1024px; bottom tabs under 640px.
- Removed Calendar from nav (redirects to Overview); Availability types kept. BUILD-PLAN §4 updated. Added Settings.
- Overview: welcome, status card, three enquiry stats (no money), latest five + WhatsApp, progress ring + unfinished-only checklist.
- Shared sticky save bar (Discard / Save) + leave warning; empty states on lists; dashboard type tokens.
- Verification: lint, typecheck, tests, production build.

Routes to check:
- `/vendor-studio`
- `/vendor-studio/enquiries`
- `/vendor-studio/profile`
- `/vendor-studio/media`
- `/vendor-studio/weddings`
- `/vendor-studio/settings`

Next up:
- Backend; optional form redesign prompt 4.

### 2026-11-24 · Profile ↔ dashboard sync

Done:
- Audit in `docs/v2/profile-sync.md`; registry in `src/lib/profile-sections.ts` drives vendor/venue sticky nav and empty-hiding.
- Filled missing editors: avatar, about photo, testimonial place, per-package unit, full venue fields, interview (published edits → `pendingInterview` / In review; `/demo` approve).
- Venue “View my profile” / preview / demo links go to `/venues/{slug}`. Updated `docs/field-map.md`; `tests/profile-sections.test.ts` guards editors.
- Verification: lint, typecheck, 86 tests, production build.

Next up:
- Prompt 4 redesign of dashboard forms if needed; backend.

### 2026-11-24 · Portal venue field editor

Done:
- Added `VenueFields` on vendor studio **Profile** for the full `VenueDetails` shape: capacity, spaces, space details, room tiers, food, rules, overview facts, estimate, season months, location, and 360° tour (scenes, links, markers) with portfolio photo pickers.
- Replaced the thin venue block (tags + min/max only) with `VenueFields`, still gated to the venues category.
- Verification: lint, typecheck, tests, production build.

Next up:
- Hero refinements if needed; backend.

### 2026-11-24 · Registration dropdown and Back

Done:
- Category and city on the vendor application use a custom menu (ivory row, gold mark) instead of the browser’s native list.
- ← Back on the first step returns to the intro; later steps still go to the previous step.

Next up:
- Hero refinements if needed; backend.

### 2026-11-24 · Nav label: Contact us

Done:
- Renamed the `/contact` nav link from "Free planning help" to "Contact us" in desktop nav (`nav.ts`) and the mobile menu CTA.

Next up:
- Hero refinements if needed; backend.

### 2026-11-24 · Nested scroll / Lenis (forms & overlays)

Done:
- **Cause**: Lenis was capturing wheel/trackpad on the page, so nested panels (Book now form, drawers, story viewer) only moved if you dragged the scrollbar.
- **Fix**: `allowNestedScroll: true` on SmoothScroll; `usePageScrollLock` stops Lenis while overlays lock the body (wired through `useFocusTrap` + story/lightbox/photo/film viewers); `data-lenis-prevent` + `overscroll-contain` / `min-h-0` on scrollable overlay panels.

Next up:
- Hero refinements if needed; backend.

### 2026-11-24 · Story viewer scroll fix

Done:
- **Fix**: `AlbumStoryViewer` scroll pane was a flex child without `min-h-0`, so `overflow-y-auto` never engaged; also Lenis was eating wheel events. Added `overflow-hidden` on the dialog, `min-h-0` / `overscroll-contain` on the scroller, and `data-lenis-prevent`.

Next up:
- Hero refinements if needed; backend.

### 2026-11-24 · Restore vendor profile hero

Done:
- **Revert**: Vendor profile hero back to the previous full-bleed dark cover (avatar, name, tagline, meta row, Inquire/WhatsApp) plus the horizontal key-facts strip — undid the ivory mast / centred uppercase name layout.
- **Kept**: Pricing Book now, story viewer, founder/dashboard polish from the same session.
- **Verification**: lint, typecheck, tests, production build.

Next up:
- Small refinements to that restored hero if needed; backend.

### 2026-11-24 · MaskedHeading list key warning

Done:
- **Fix**: JSX entries in `MaskedHeading` `lines` arrays now carry keys (same pattern as HeroV2). Cleared the React key warning on `/real-weddings` and the same unkeyed-fragment pattern on saved, about, contact, soulmates, blogs, terms, privacy, and VendorBrowse.
- **Docs**: `MaskedHeading` prop comment notes that element lines need keys.
- **Verification**: lint, typecheck, 83 tests, production build.

Next up:
- Backend; optional Soulmates create if confirmed.

### 2026-11-24 · Real weddings city filter dropdown

Done:
- **Fix**: City `FilterSelect` on `/real-weddings` no longer stretches with `flex-1` (menu was anchoring mid-row over the style tabs). Menu is absolutely positioned under the trigger with `menuAlign="end"`.
- **Type**: `--text-small` 14px → 15px; style tabs use `text-small`; filter options get slightly taller tap rows.
- **Verification**: lint, typecheck, tests, production build.

Next up:
- Backend; optional Soulmates create if confirmed.

### 2026-11-24 · Vendor profile polish + dashboard sync

Done:
- **Hero / mast**: ivory mast with centred uppercase name + Inquire; full-bleed cover with tagline and CTAs; trust strip limited to ≤5 centred facts (no overflow from category fields).
- **Wedding stories**: frame-by-frame story reader (`AlbumStoryViewer`) with title, lede, progress and scrolled photos — replaces image-only lightbox.
- **Founder**: poster/film band + caption + about paragraphs; editable in Profile · About the founder.
- **Pricing**: Book now opens contact Inquiry drawer (collection prefilled); no payment.
- **Dashboard**: Media · Wedding stories editor; Profile packages (note, inclusions, featured); field-map updated.
- **Fix**: VendorBrowse list key warning.
- **Verification**: lint, typecheck, 83 tests, production build.

Next up:
- Backend; optional Soulmates create if confirmed.

### 2026-11-23 · v2 session 7: full audit

Done:
- **Soulmates create** skipped per BUILD-PLAN §4 (waiting list only).
- **SEO**: `pageMeta` in `src/lib/seo.ts` (title, description, canonical, OG/Twitter image); applied across public listings, detail pages, legal, honeymoon lists, and noindex auth/account/saved routes. Sitemap already covers all public routes; robots excludes private ones. Footer FAQs + Gallery confirmed.
- **A11y / content**: home tile alts; vendor count string for screen readers; decorative signup images `aria-hidden`. No invented category/review counts; Kind words only; dashboard stats from Inquiry.
- **Browser**: home, vendors (+ filters), vendor + venue profiles, honeymoon, vendor login → studio overview. Filters, forms and section nav working.
- **Verification**: lint, typecheck, 83 tests, production build. Write-up in `docs/AUDIT.md` (incl. backend leftovers).

Next up:
- Backend integration; optional Soulmates create if the client confirms; licensed photography pass.

### 2026-11-23 · v2 session 6: vendor dashboard

Done:
- **Shell**: sidebar (desktop) + bottom tab bar (mobile), View my profile, completeness meter, log out. Screens: Overview, Enquiries, Photos and videos, Profile, Real weddings, Settings. Calendar removed from nav.
- **Overview**: welcome, status card, three Inquiry status stats, latest five + WhatsApp, completeness checklist. No analytics chart.
- **Enquiries**: `/vendor-studio/enquiries` — form submissions only; status tabs, table/cards, detail drawer (WhatsApp / call / email, status, private note). No board, Add lead, or quotes.
- **Calendar**: removed (Availability types kept for later).
- **Media**: PhotoManager + highlights/cover + 360 detection, films as YouTube/Vimeo links.
- **Profile**: long sectioned form with jump chips; category fields from definitions; venue spaces when relevant; kind words / FAQs / pricing / submit. Field map updated to the new screens.
- **Real weddings**: submit with permission checkbox; `weddingSubmissions` status on the listing.
- Legacy studio routes redirect into the new screens. Lint, typecheck, 83 tests (field-map), production build.

Next up:
- Session 7: Soulmates (only if confirmed) and full audit.

### 2026-11-23 · v2 session 5: login, signup and couple account

Done:
- **`/login` (couples)** and **`/vendor/login`**: shared login card (email + password, Show, Keep me logged in, Forgot password → check inbox, Continue with Google mocked, “You’re in” transition). No mobile OTP or magic link. Layout matches the reference (photo + form). Demos: `couple@gmail.com` / `123456`, `vendor@gmail.com` / `123456`.
- **Couple onboarding**: three questions (names, wedding month, city) + terms for new accounts; demo couple is pre-onboarded.
- **`/account`**: wedding space — Overview, Shortlist (Saved store), Enquiries (Inquiry status only, no quote), Compare (≤3), Details, Notifications, log out. No payments, no in-app chat. New enquiries attach `coupleEmail` when a couple session exists.
- **`/list-your-business`**: intro screen + multi-step shell (Business → Contact → Review) with “how couples will see you” card, optional Founding Partner checkbox, success screen. Short fields only per plan §4.
- **Verification.** Lint, typecheck, production build.

Next up:
- Session 6: vendor dashboard (`/vendor-studio`) from the client reference.

### 2026-11-23 · v2 session 4: honeymoon

Done:
- **Landing `/honeymoon`**: Where-to + Mood search, moods, five-star stays, optional film band, packages, experiences with “Add to my plan” + plan tray, how it works, India/overseas destinations, planning form (`createPlanningRequest`), PartnerBand (hidden when no honeymoon partner).
- **Packages**: `/honeymoon/packages` listing + `/honeymoon/packages/[slug]` — overview, route, day-by-day accordion, stays, included/not, moments, collections as “from” prices, gallery, good to know, FAQ, **Request to book** → `createInquiry` (no payment / GST / TCS). Reviews hidden.
- **Stays**: `/honeymoon/stays` listing + `/honeymoon/stays/[slug]` — Mistwood Estate (fictional Coorg stay; not WelcomHeritage Ayatana). Overview, rooms, experiences, dining, evening, gallery, films, getting there, Request to book → Inquiry.
- **Data / api**: `hotels` + `travel-agencies` categories; hotel + agency sample listings; enriched `HoneymoonPackage` / `HotelProfile` / experiences; `listStays`, `getStay`, package/experience helpers.
- **Verification.** Lint, typecheck, tests, production build.

Next up:
- Session 5: login, signup and couple account.

### 2026-11-23 · v2 session 3: real-wedding story page

Done:
- **`/real-weddings/[slug]`** rebuilt from `extracted/real-wedding` as `<RealWeddingStory>` (`src/components/stories/`, styles in `src/styles/real-wedding.css` scoped under `.story-page`): reading-progress line, ivory hero opener (eyebrow, couple names with the gold `&`, subtitle, full-screen photo), credit strip, sticky Roman-numeral chapter nav with a scroll spy, intro with drop cap + glance list, chapter galleries (single / pair / mosaic / petals rows, first row full-screen), editor's pull quote, palette drawn from the photographs, "Every detail" chapter (photo + details list), "The Night" as muted in-view video clips with sticky pause (reduced motion leaves them paused), credits cards linking `/vendors/[slug]` and `/venues/[slug]`, "Get the look" into filtered `/vendors` lists, the all-photographs strip with the shared `Lightbox`, and the submit-a-wedding band to `/contact`. Every section hides without data; minimal stories fall back to flat photo rows, credit-derived facts and a couple/city/date/style glance.
- **Data.** `goa-beach-wedding` enriched into the rich featured coastal story ("Vows at the edge of the sea", Mira & Sahil at The Courtyard House) filling every new `RealWedding` field — hero copy, intro, credit strip, glance, pull quote, 6 chapters with captioned figures and row layouts, 6 night clips, palette with notes, details, getTheLook — using the 16 reference photographs (`/ref/real-wedding/image-01…16.webp`) and clips (`video-01…06.mp4`). Credits link published vendors (aperture-marigold, petal-and-thread, mehr-studio) and the courtyard-house venue via the new `venueSlug`.
- **api.ts.** `getWedding` now applies the published-only link rule to `venueSlug` as well as `vendorSlug`.
- **Verification.** Lint, typecheck, 83/83 tests, production build; checked in the browser at 1440px and 390px (hero, nav spy, galleries, pull, palette, night autoplay/pause, lightbox).

Decisions / gotchas:
- Pull quote renders after chapter I and the palette after chapter III (or the last chapter when shorter), matching the reference order.
- Credit and "Get the look" card images are deterministic picks spread across the story's photographs (the data has no per-card photo field).
- Figure captions stay in aria-labels and lightbox alts; the reference's final pass hides on-photo captions.

Next up:
- Session 5: login, signup and couple account (honeymoon Session 4 done).

### 2026-11-23 · v2 session 3b: remaining public pages in the v2 language

Done:
- **Hero pattern everywhere.** The pages the client's files don't include now open with the v2 hero (gold `Label` eyebrow, EB Garamond headline with one gold `<em>`, lede): `/real-weddings`, `/blogs`, `/saved`, `/about`, `/contact`, `/privacy-policy`, `/terms`. Filters, tabs and `?show=` paging on the listings are unchanged (URL params intact); the real-weddings grid stays three `StoryCard`s per row on desktop.
- **Journal naming.** `/blogs` metadata title is "Journal"; the article breadcrumb and "Keep reading" section say Journal. Routes stay at `/blogs`; article body blocks untouched (ready for Sanity).
- **Category-in-city breadcrumb.** `VendorBrowse` now shows Home / Vendors / Category (link) / City on pinned `/vendors/[category]/[city]` pages; the bare and category views are unchanged.
- **404.** Added the label eyebrow and gold accent word to the existing dark hero.
- **Soulmates landing.** `/soulmates` replaced the holding page: hero, three principles (introductions not profiles, private by design, no DOB/income/ID), and a waiting-list form (name, email, optional city) in `src/app/(site)/soulmates/WaitlistForm.tsx` calling `createSoulmatesWaitlist` from `@/lib/journey-api`, with a success state. Waiting list only, per the BUILD-PLAN decision.
- **Verification.** Lint, typecheck, 83/83 tests, production build.

Decisions / gotchas:
- No invented numbers anywhere; the Soulmates page promises exactly one email and asks for nothing sensitive.

Next up:
- Session 5: login, signup and couple account.

### 2026-11-23 · v2 session 2b: venue profile

Done:
- **360 viewer.** Ported the venue reference WebGL viewer exactly into `PanoViewer` (same shaders, pitch limit 0.14, drag / keyboard / wheel / zoom buttons, auto-rotate, full screen, pause off-screen, tap-to-load poster, scene chips). Scenes are image URLs from data. `VenueTour` and `PhotoSphere` (portfolio lightbox + studio preview) both use it; 2:1 equirectangular detection unchanged.
- **`/venues/[slug]`** renders `<VenueProfile>`: cover hero, key facts, sticky chips, overview, spaces (360 jump), tour, “Will we fit?” planner, stay, food & rules, packages + rough estimate, gallery, Kind words, getting there, month enquire (`createInquiry`), sticky bar.
- **Data / field-map.** Richer `VenueDetails` (`spaceDetails`, `roomTiers`, `rules.items`, `estimate`, `overviewFacts`, `location`). Field-map rows updated; sample data on Courtyard House and Bagh-e-Noor.
- **Verification.** Lint, typecheck, 83/83 tests (field-map included), production build.

Decisions / gotchas:
- Kind words — never “Reviews”; no star ratings.
- Month chips: open / value / peak / closed from listing data only; closed disabled; no invented “fully booked”.
- Estimate ± band matches the reference `est()`.

Next up:
- Session 3: real weddings, journal and remaining public pages.

### 2026-11-23 · v2 session 2: vendor profile

Done:
- **`/vendors/[slug]`** rebuilt from `extracted/vendor-profile`: cover mast with share, at-a-glance facts strip (no ratings), sticky section nav, “Inside the stories” album carousel, portfolio (`PhotoGrid` + viewer), wedding stories with lightbox, Kind words (testimonials + press names), about, optional Voices interview, founder band, pricing collections (featured gold border), films with click-to-load YouTube embeds, FAQ, check-availability form (`createInquiry`), sticky bottom bar (price, save, WhatsApp, Check availability). Empty sections hide. “Replace photos” and the review-writing form are gone.
- **Data.** `FounderProfile`, `Testimonial.location`, interview Q&A / lede / duration, `Package.featured`, `Film.youtubeUrl` mapped through `listing-view`. Field-map row for founder. Sample data on Aperture & Marigold (testimonials, press, interview, founder) and YouTube URLs on sample films.
- **Shared profile pieces.** `ShareProfileButton`, `InsideStories`, `KindWords`, `InterviewBlock`, `FounderBand`, `FilmYouTube`; `InquiryForm` writes via `createInquiry`.
- **Verification.** Lint, typecheck, 83/83 tests (including field-map), production build.

Decisions / gotchas:
- Kind words are vendor-entered quotes, never labelled as verified reviews.
- At-a-glance uses listing facts only; no rating or review count until reviews exist.
- Venue profiles moved to `<VenueProfile>` in session 2b (exact 360 viewer).

Next up:
- Session 3: real weddings, journal and remaining public pages (`docs/v2/CURSOR-PROMPTS.md`).

### 2026-11-23 · v2 session 1: homepage and vendors listing

Done:
- **Homepage** rebuilt from `extracted/home`: hero with search pill (Where / What, grouped categories), trust row (no review claims), eight category tiles without counts, sticky video moments, statement band, how-it-works, real weddings, popular vendors, planning-help form (writes `PlanningRequest` via `journey-api` localStorage), worlds (vendors / soulmates / honeymoon), journal, `JoinBand`, city pills. `PartnerBand` kept and hidden when inactive.
- **`/vendors`** rebuilt from `extracted/vendors`: ivory hero + breadcrumb, SearchPill with name search, sticky filters (starting price, style, travels, Wedoura picks — no rating filter or sort), list/grid views, show more (`?show=`), enquiry drawer (`createInquiry` per vendor), shortlist tray + “Enquire with all”. All filters are URL params and server-rendered via `searchParams` / `pickParams`.
- **Shared:** `SearchPill`, `VendorTile`, `VendorListCard`, `VendorFilters`, `EnquiryDrawer`, `ShortlistDrawer`, `PlanningHelpForm`.
- **API:** `listVendors` gained `styles`, `travels`, `featuredOnly`; budget bands match the reference; `VendorSummary` carries tagline, styles, citiesServed, travels; `createInquiry` and `createPlanningRequest` documented.
- **Verification.** Lint, typecheck, 83/83 tests, production build (87 pages). Spot-checked home and vendors in headless Chrome at 1440.

Decisions / gotchas:
- Trust line uses “Hand-picked vendors” instead of “Verified reviews”.
- Category search placeholder does not say “28 categories”.
- Planning form keeps WhatsApp as in the reference; newsletter and planning saves stay on-device until the backend exists.

Next up:
- Prompt 2: vendor profile and venue profile (including the exact 360 viewer).

### 2026-11-23 · v2 session 0: extraction, design system, shell, data

Done:
- **Extraction.** `scripts/extract-reference.mjs` streams every `docs/reference/client-v2/*.html` (the script is the only reader). Embedded images and videos are saved under `public/ref/<page>/`, deduplicated by hash. `docs/reference/client-v2/extracted/<page>/` has `markup.html` (scripts and styles removed, data URIs replaced), `styles.css`, `script.js` and `summary.md`. Venue 360 panoramas that lived as raw base64 script bodies are files too.

  | Page | Images | Videos |
  |---|---:|---:|
  | couple-account | 16 | 0 |
  | home | 24 | 2 |
  | honeymoon | 17 | 1 |
  | honeymoon-package | 19 | 0 |
  | honeymoon-stay | 19 | 8 |
  | real-wedding | 22 | 6 |
  | soulmates-create | 9 | 0 |
  | vendor-dashboard | 2 | 0 |
  | vendor-login | 1 | 0 |
  | vendor-profile | 20 | 0 |
  | vendor-signup | 9 | 0 |
  | vendors | 27 | 0 |
  | venue-profile | 17 | 0 |

- **Design system.** EB Garamond (400/500/600, italic 400/500), Bodoni Moda 400 for the wordmark only, Jost 400/500. Ivory `#FAF7F2`, sand, parchment, ink `#111111`, copy `#1D1B19`, mute `#4F4A42`, gold `#C8A96A`, gold text `#9A7A42`, hairline `#DDD5C6`. Labels 11.5px / 0.3em, buttons 12px / 0.24em / 48px. Styleguide updated, including the new shared pieces.
- **Shell on every public page.** Ink announcement strip, split header (Find vendors, Real weddings, Soulmates | wordmark | Honeymoon, Journal, Free planning help, List your business), full-screen mobile menu, footer with The Wedoura Letter (validates, success state, sends nothing). Split links from the `xl` breakpoint. Mobile bottom bar removed (`--bottombar-h: 0`). `/soulmates` is a short holding page so the nav is not a 404.
- **Data.** 25 categories in the four search-panel groups (Photo & film, Planning & venues, Beauty & style, Décor, food & fun), mapped onto the 11 vendor kinds. The six existing slugs and their extra fields are unchanged. Venue details can carry spaces, rooms, food, rules, facilities and months; travel, honeymoon packages, experiences, testimonials, interview, availability, inquiry stage, couple account, planning request, subscriber and Soulmates waitlist are typed. Sample reads go through `src/lib/api.ts`. Contract and field-map updated. No ratings or invented counts.
- **Shared components.** Lightbox, section header, join band, FAQ accordion, video tile (plays in view, pause button), multi-step form shell.
- **Verification.** Lint, typecheck, 83/83 tests, production build (87 pages). Headless Chrome on `next start`: announcement, split nav and letter form present; hamburger hidden at 1440 and working at 390 (Escape closes the menu); invalid and valid newsletter states; lightbox closes on Escape; the form shell shows Continue; existing routes including a vendor, a venue tour and a 404 still render inside the shell.

Decisions / gotchas:
- The search panel names 25 categories. Do not print a category count on the site.
- Wedding transport uses the planner kind. There is no thirteenth kind.
- Journal is `/blogs`. Free planning help is `/contact` until the homepage plan section exists.
- The couple login password is still for a later session. Demo vendor login is unchanged (`vendor@gmail.com` / `123456`).
- The sample honeymoon package is a fictional Coorg stay.

Next up:
- Prompt 1: the homepage and `/vendors`, from `docs/v2/CURSOR-PROMPTS.md`.

### 2026-11-19 · 360° photo support for all vendors + linked venue tours

Done:
- **Data.** `Photo.projection?: "flat" | "equirectangular"` (absent = flat). `VenueDetails.tour` restructured
  to `VenueTourData`: `scenes` (id, **photoId** into the listing's portfolio, name, startYaw), one-way `links`
  (from, to, yaw) and `markers` (scene, yaw, pitch, label) — all angles in degrees. Scenes referencing
  portfolio photos closes the old approval bypass: pending-media rules reach tours through the portfolio, and
  `resolveTour` (src/lib/tour.ts) drops scenes whose photo is hidden. Dead `view360Url` removed. Mock-store
  VERSION bumped to 2 (tour shape change resets the demo store). Contract + field-map updated.
- **Upload detection** (src/lib/upload.ts + pure helpers in src/lib/panorama.ts, unit-tested): a photo is 360
  when 2:1 within 1% or its XMP head carries GPano ProjectionType=equirectangular; detected 360s under 4000px
  wide are rejected with a clear message, the rest keep up to 4096px (lower JPEG quality to respect the
  localStorage budget) and get `projection: "equirectangular"`.
- **Portal.** PhotoManager cards grew a "360° photo" toggle (blocked with a message when the stored photo is
  under 4000px), a 360 badge and an inline live sphere preview. New venues-only **360 tour** screen
  (/vendor-studio/tour, gated in StudioShell via a per-item `when(listing)` filter): pick 360 portfolio photos
  as scenes, name and reorder them, set the starting view from the live preview ("Use current view"), place
  arrows (per-link yaw) and markers. The old TourEditor on Category & services is gone.
- **Public site.** `Badge360` marks equirectangular photos in PhotoGrid, PhotoCard and the portal. PhotoViewer
  branches on projection: 360 photos open in Photo Sphere Viewer (new `PhotoSphere` component — drag/touch
  look-around, scroll+pinch zoom, gyroscope, fullscreen, gentle auto-rotate until first interaction, flat
  poster until ready and on failure, credit line bottom-right); flat photos are untouched. Arrow keys still
  step photos (PSV keyboard off); on 360 slides framer drag is off and the Prev/Next buttons show on touch
  (user-confirmed). All PSV loading goes through one lazy entry point (src/lib/sphere.ts, in-effect dynamic
  imports), so nothing ships until a 360 opens. VenueTour now renders resolved scenes with real per-link yaws,
  per-scene starting views, markers (markers-plugin, styled `.wedoura-tour-marker`) and per-scene credits; the
  "360° view" block hides entirely when no tour resolves. Added @photo-sphere-viewer/autorotate-plugin +
  markers-plugin (5.15.1, matching core).
- **Sample imagery.** public/360 now holds four real CC0 equirectangular panoramas from Poly Haven, downscaled
  to 4096×2048 (pano01 cloister courtyard · Elvis Posa; pano02 formal garden · Dimitrios Savva/Jarod Guest;
  pano03 vestibule · Sergej Majboroda; pano04 glass passage · Greg Zaal); credits in alt.json, shown small in
  the viewer; the stretched sample-0x fakes are deleted and public/360/README.md documents the pipeline.
  scripts/photos.mjs now also scans public/360 (validates 2:1 and ≥4000px) into src/data/photos.ts with the
  projection flag; seed.ts draws from flat photos only. Both photographers (aperture-marigold, saffron-frames)
  carry one 360 photo in their portfolios; both venues carry three and a three-scene linked tour with distinct
  names, links and markers.
- **Verification.** Lint, typecheck, 83/83 tests (new panorama + resolveTour suites, updated venue builder),
  build (86 pages). New `scripts/screenshots-360.mjs` against `next start`: 14/14 checks at 1440 and 390
  (badges in both profile grids, sphere viewer opens with visible Prev/Next, arrow key steps off the 360
  slide, tour opens with 3 spaces and scene switch), captures in docs/screenshots/360. Full
  `scripts/audit.mjs`: 50/50 (its tour check now expects "Palace gardens").

Decisions / gotchas:
- Tour angles are stored in degrees (friendlier to edit); `degToRad` converts at the PSV boundary.
- On touch, drag inside a 360 photo looks around; moving between photos uses the Prev/Next buttons (shown on
  touch for 360 slides only) — per user decision; flat photos keep swipe-to-next.
- Marking a flat-stored photo as 360 after upload can't recover resolution (stored at ≤1200px), so the toggle
  refuses under 4000px and asks for a re-upload of the original.
- Samples kept at 4096×2048 (~0.7–1.5 MB each) per user decision; Poly Haven originals are 8K if sharper
  zoom is ever wanted.

Next up:
- Optional: a 360 specimen on the styleguide page; an Indian palace panorama from Wikimedia Commons if a
  suitably licensed one is found; surfacing tour scenes in the venue's Spaces tiles.

### 2026-11-17 · Round 6: client design feedback across the public site

Done:
- **Typography.** Cormorant Garamond 300/400 (+ light italic) replaces Instrument Serif; Jost 300/400/500
  replaces DM Sans (`src/styles/fonts.ts`, token font stacks). Headlines default to weight 300 (`h1–h4` in
  globals.css; `font-regular` where 400 is wanted — card/vendor names). Sizes up because Cormorant runs small:
  hero 44→88px, section titles (h1 token) 34→64px, display to 128px. Labels 12px / label-lg 13px at Jost 500
  uppercase with 0.26–0.32em tracking (`label`, `nav-link`); `Text lead` is now Jost 300 at 20px+ (was serif).
  Floor is now: body ≥16px (17px standard), labels may be 12px, nothing under 12px (CLAUDE.md updated).
- **Colour.** Ink `#1a1816`, mute `#5f5a52`; new `gold-deep #8A6D3B` for small gold labels
  (`Label tone="gold"`). One italic accent word per headline is gold via a global `h1 em, h2 em` rule
  (+ `.accent-em`); accents added to the homepage section headlines. Styleguide hexes/copy updated.
- **Space.** `--spacing-section: clamp(96px,12vw,170px)`; `--container-site` 1680→**1360px**;
  new `--spacing-card-gap: clamp(20px,3vw,44px)` on every card grid. Homepage sections moved from
  section-sm to full section rhythm; featured/blog grids moved from container-wide to container-site.
- **Vendor cards.** New `--aspect-card: 3/4.4`; text moved **below** the image (avatar + serif name,
  city · category, hairline price row with the price in gold-deep); no more gradients; save button keeps a
  quiet ink/30 disc. Grids are 1 / sm:2 / lg:3 everywhere (home, /vendors, category-in-city, saved, demo cards);
  the 4-across tier is gone. Homepage shows 6 featured (was 8), 3 weddings (was 6), 3 journal posts, each with
  its "See all" link (already present).
- **Hero video.** `HeroV2` accepts `video={src,poster}`; the homepage passes it when `public/films/hero.mp4`
  + `hero.jpg` exist (fs check; crossfade otherwise — today's state). Muted loop, plays only in view, off under
  reduced motion and `navigator.connection.saveData`, poster until `onPlaying`. Steady scrim: flat ink/35 +
  bottom-up gradient in both modes.
- **Partner band.** `Partner` type + `listPartners(placement)` (active + date-window rule enforced in api.ts,
  like the listing rule) + `src/data/partners.ts` (one clearly generic "Maison Example" placeholder, no real
  brand); `GET /partners?placement=` row + note in api-contract.md. `PartnerBand` renders after the hero —
  gold "In partnership with" label, brand wordmark (logo when supplied), one image, one line — hidden when no
  active partner exists.
- **Verification.** Lint, typecheck, 69/69 tests, seedless build (85 pages) and `build:seed` (330 pages) both
  pass; `scripts/screenshots-round6.mjs` against `next start`: 8/8 checks (no overflow at 1440/390, partner
  band present, six featured cards), no console errors; full-page screenshots in `docs/screenshots/round-6/`
  (home + aperture-marigold profile at 1440 and 390). Spot-checked /vendors grid, a pinned category-city page,
  a story and the styleguide.

Decisions / gotchas:
- The `h1 em`/`h2 em` gold rule is decorative and global; don't put `<em>` in headlines that shouldn't carry
  the accent (none of the data-driven names do).
- Screenshot text checks against `innerText` must be case-insensitive: labels are CSS-uppercased.
- Real hero film + poster, and the real partner brand's name/logo/image, still pending from the client.

Next up: swap in real partner assets and hero film when supplied; consider gold-deep for more meta accents if
the client asks; re-run `scripts/audit.mjs` after the next content drop.

### 2026-11-17 · Vendor avatar + card and hero polish

Done:
- **Avatar field.** Optional `avatar?: Photo` on `VendorListing`, `VendorSummary` and `VendorDetail` (round
  vendor mark; UI falls back to the first card photo). Threaded through `listingToSummary`/`listingToDetail`
  with the pending-media guard and added to `listingMediaIds`; all 12 sample vendors picked a portrait from
  their own photos (venues get a place-mark). Contract note in api-contract.md; field-map.md row added.
- **VendorCard.** Identity row top-left (circular avatar with a white ring — 36px at phone widths, 44px from
  md — name and city in white) over a new top-down scrim; bottom gradient strengthened
  (`from-ink/85 via-ink/35`); bottom block now category + price (city moved up, no duplication). Save button,
  4:5 image, hover cycling unchanged; applies to every card surface via the one component.
- **Profile hero.** Fixed height (60svh mobile / 72svh desktop), stronger bottom-up scrim
  (`from-ink/95 via-ink/45 to-ink/10`); bottom-left block: breadcrumb → 72px avatar → serif name → tagline →
  one dot-separated meta line (category · city · from-price) with the Verified chip (gold border + mark,
  white label) by the category. Key-facts strip tightened (py-7/10, serif values `leading-tight`,
  `min-w-0 break-words` so long values wrap instead of overflowing).
- **Verification.** Lint, typecheck, 69/69 tests (mapping toEqual + builder updated in lockstep; field-map
  check covers `avatar`), `npm run build`; spot-checked hero and card grids at 1440 and 390 against
  `next start` — no horizontal overflow. Screenshots intentionally not added to docs (per request).

### 2026-11-17 · Round 5 follow-up: live demo vendor, field parity, profile and portal redesign

Done:
- **Seeded live vendor.** `vendor@gmail.com / 123456` now owns the published **Aperture & Marigold** listing
  (`lst-01`): the first demo login upgrades the slim seed row in place to the full sample listing (status and
  prior edits preserved), so the studio opens on real, editable, Published data. All of it stays in
  `src/lib/demo-credentials.ts` (delete with the backend). Demo inquiries re-pointed at `lst-01`; `/demo`
  still acts on every listing.
- **Edits show on the live profile.** `/vendors/[slug]` now renders `DemoPublicProfile` as a hydration overlay
  on known slugs too: the server-rendered profile stays the SEO content, and a store-published version of the
  same slug (i.e. studio edits) swaps in client-side through the shared `listing-view` mapper. `DemoVendorCards`
  excludes sample-prefixed rows so Aperture never appears twice in `/vendors`. Verified end-to-end with a
  scripted login → tagline edit → autosave → public page check.
- **Field parity.** `Package.inclusions?: string[]` added to the contract ("what's included" bullets; sample
  packages filled). New `docs/field-map.md` maps every publicly rendered element → `VendorListing` field →
  portal screen; `tests/docs/field-map.test.ts` fails the run when a field `listingToDetail` exposes publicly
  has no row (it caught a missing FAQ row immediately). Category-specific fields remain generated from
  `Category.fields` on both sides.
- **Public profile redesign** (`src/components/profile/`): magazine cover (softer gradient, gold Verified mark,
  city · price under a short gold rule), key facts as inline serif stats with hairline separators, new quiet
  "Also serves …" line (`citiesServed`), truly sticky subnav with ink underline on the active section, albums
  2-up with formatted `album.date`, About with services + styles as hairline chips and ImageReveal portrait,
  pricing cards with `inclusions` as a gold-check list, calmer grouped inquiry aside (sticky from lg) and
  action bar, InquiryForm with helper text + aria-invalid wiring.
- **Portal redesign** (`src/components/studio/`, `src/app/vendor-studio/`): sidebar regrouped
  Studio / Profile / Media / Business with pinned View preview + Sign out; every screen is ScreenHeader +
  white `StudioCard` groups; SaveState is a quiet Saving/Saved chip; Overview checklist is visual (progress
  bar, each item links to its screen) with status, review-note and pending-media notices plus recent
  inquiries; Pricing gains a per-package **inclusions editor** (add/reorder/remove); PhotoManager gets a
  media-manager toolbar, upload and rejected states; Albums/Films/FAQs get designed empty states and film
  reordering. Autosave, lifecycle and mock-store mechanics untouched.
- **Verification.** Lint, typecheck, 69/69 tests (8 files), `npm run build`; `scripts/screenshots-round5.mjs`
  against `next start` on 3001: 14/14 checks (no overflow at 390/1440, login lands in studio, Aperture &
  Marigold Published), no console errors; screenshots in `docs/screenshots/round-5/` (profile, portal
  overview/photos/pricing at 1440 + 390). `docs/api-contract.md` updated (inclusions, demo seed, overlay).

Decisions / gotchas:
- The public profile overlay only swaps in when the store row has content (`useDemoPublishedListings` guard),
  so untouched browsers keep the pure server render.
- Seeded build (`build:seed`) not re-run this session: list rendering and seed generation are untouched.

Next up: optional browser pass on the venue profile variant; consider rendering `contact.instagram`/`website`
links on the profile (currently JSON-LD only, mapped in field-map.md).

### 2026-11-17 · Honeymoon detail pages, blogs, stories and profile polish

Done:
- **Honeymoon:** `/honeymoon/[slug]` detail pages (overview, experiences, gallery, why couples, practical notes,
  `HoneymoonPlanForm`); index grid links to full pages (six destinations); `?place=` redirects; `getDestination` in
  api + contract; sitemap + audit updated.
- **Blogs:** list page featured “Latest” band, richer `ArticleCard` excerpts, three new sample articles (ready for
  Sanity later).
- **Real weddings:** story page key-facts strip, three-column chapter photo grids, alternating ivory/white bands.
- **Vendor profile:** portfolio heading and three-column grid.
- `npm run typecheck`, `npm run test`, `npm run build` pass.

Next up: optional browser pass on `/honeymoon/kerala-backwaters`, `/blogs`, `/real-weddings/udaipur-lake-wedding`.

### 2026-11-16 · Round 6: scale, mapping tests, remaining pages, SEO, re-audit

Done:
- **Seed at ~200 vendors.** `src/data/seed.ts` deterministically generates ~190 listings (all categories ×
  cities, varied completeness, a few unpublished), 24 wedding stories and 12 articles from the existing 46
  photographs, appended behind `WEDOURA_SEED=1` (`npm run dev:seed` / `build:seed` / `start:seed` — dynamic
  routes read the flag at request time, so `next start` needs it too). The mock store seeds from the new
  `sampleListings` export only. Both builds pass; seeded build prerenders ~195 profiles.
- **Tests (vitest, new).** 65 tests in `tests/`: the portal→public mapping check (a vendor built from
  `emptyListing()` with every field filled and published appears field-by-field on the card, the rendered
  profile, under every matching filter and in search; phone/admin fields nowhere; pending media hidden
  publicly, shown in previews), lifecycle invisibility for every non-published status (lists, lookups,
  counts, featured, similar, films, gallery, search, **sitemap**; credits keep names, lose links), empty
  sections hidden with a minimal profile still complete, paging at 200 vendors, gallery filter-before-page,
  seed determinism, JSON-LD builders (never ratings/reviews). Tests mock `@/data/vendors` via `vi.hoisted`;
  component tests run in jsdom with next/image/link mocks. They caught two real gaps, both fixed:
  `publishedAt` missing from `listingToSummary`, and styles + category field values never rendering on the
  public profile (now key facts labelled from `Category.fields`, passed as `categoryFields` into
  `VendorProfile` by profile pages, previews and the demo overlay).
- **Scale behaviour.** `publishedAt` added to the contract (featured sort is featured → featuredOrder →
  newest → name). Search is `GET /api/search?q=` (≤5/3/3, debounced fetch in SearchOverlay) — the full
  vendor index no longer ships on every page; `getSearchIndex` is gone from api and contract. `/saved`
  fetches only its shortlisted slugs (`/api/vendors/by-slugs`, `/api/weddings/by-slugs`; `GET /vendors` and
  `GET /weddings` gain `slugs`). Homepage fixed-size: `listFeatured` (8, tabs intact), weddings scroller
  capped at 6, films at 6, counts rendered on category and city tiles (`PhotoTile` gained `meta`).
  `/real-weddings` pages through the api (featured story sorts first; the silent 50-row default no longer
  loses stories), `/blogs` gained `?show=` paging + `listArticleCategories()`, `/gallery` pages with the
  category filter inside the api (before pagination). All limit-999 fetch-alls replaced.
- **Category-in-city pages.** `/vendors/[slug]/[city]` (slug doubles as category; anything else 404s so
  profiles never soft-render with an extra segment) with own title/description/canonical, breadcrumb JSON-LD,
  pinned rendering through the new shared `VendorBrowse` (extracted from /vendors; pinned filters applied,
  not rendered), sibling-city links on the pinned pages, pretty-page chips on filtered /vendors, pairs from
  `listCategoryCityPairs()` (`GET /categories/cities`), all in the sitemap.
- **Remaining pages.** Privacy policy and terms rewritten as complete copy (dated, no "preview" flags);
  contact page shows the site email and the form success dropped its dev wording; footer socials (and site
  name/email) come from `src/lib/site-config.ts` — empty link = hidden icon. VenueTour lost its hardcoded
  "placeholder 360°" captions (data drives it; portal tours flow through the demo overlay) and tour uploads
  keep 4096px (`TOUR_MAX_LONG_EDGE`). `/saved` noindexed.
- **SEO.** `app/sitemap.ts` (static pages, published profiles/venues with `publishedAt` lastmod, stories,
  articles, category-in-city pages; excludes /demo /login /vendor-studio /saved /styleguide) and
  `app/robots.ts`. Canonicals on every page; absolute OG images + twitter `summary_large_image`; home page
  metadata; JSON-LD via `src/lib/schema.ts` + `<JsonLd>`: Organization + WebSite (SearchAction) in the root
  layout, LocalBusiness/EventVenue + BreadcrumbList on profiles, Article on stories, BlogPosting on posts.
  The studio layout became a server wrapper exporting `robots: noindex` around `StudioLayoutClient`.
- **Audit.** `scripts/audit.mjs` made count-agnostic (works seed-on and seed-off), stale selectors fixed
  (tabs/destinations are links, listbox filter strap, logged-out studio redirects to /login), new checks for
  sitemap/robots//api/search and the category-in-city routes, plus a portal pass (demo login, all 15 studio
  screens, 390px drawer). Seed-off: 50/50 checks, no console errors. Lighthouse (mobile): 82/83/77/88 perf,
  100 a11y/bp/seo everywhere (reports in docs/lighthouse/). Dead `SectionHeader` deleted; `PhotoCard` kept
  (motion pattern 2 via CardRow/styleguide). `react-hooks/set-state-in-effect` violations fixed with derived
  state and a new `useMounted()` (src/lib/media.ts).
- **Verification.** Lint, typecheck, 65/65 tests, both builds; full audit against both modes; docs/AUDIT.md
  rewritten.

Decisions / gotchas:
- vitest 5 needs `@types/node` ≥22 (bumped); cross-env for Windows env vars.
- `vi.mock("@/data/vendors")` factories must come from `vi.hoisted`; mock-store writes throw outside the
  browser, so tests build listings from the pure `emptyListing()` instead.
- The seed flag is read at request time by dynamic routes: build **and** start need `WEDOURA_SEED=1`
  (hence `start:seed`). Delete `.next` when flipping modes.
- Next forbids a `[category]` sibling of `/vendors/[slug]`, so the pretty route reuses `[slug]` as the
  category segment and 404s fast for non-category values.

Known gaps / next up:
- Real film clips, real 360 equirects, client logo, legal review of the new policy/terms copy, confirmed
  social handles (site-config). Backend: swap api.ts/vendor-api.ts internals; the new route handlers
  (/api/search, by-slugs) document the endpoints the backend must serve.

### 2026-11-16 · Round 5: the complete vendor portal at /vendor-studio

Done:
- **Contract additions** (types first, then UI): `VendorListing.reviewNote` (admin note for
  changes_requested) and `pendingMediaIds` (photos/films added while published, hidden publicly until
  approved), `Album.date`, `Inquiry.status` (new/replied/closed). docs/api-contract.md documents them plus
  PATCH /me/inquiries/{id}, POST /admin/listings/{id}/request-changes and /approve-media.
- **Route groups.** Public routes moved into `src/app/(site)/` with the chrome layout (SiteHeader, footer,
  BottomBar, page template); the root layout is bare (fonts, providers, noscript); the root 404 carries its
  own chrome. `/vendor-studio/` has its own client layout: route guard (logged out → /login; applied/
  rejected/suspended → status screens) around `StudioShell` — dense left sidebar on desktop, top bar with a
  focus-trapped slide-in menu at 390px, business name, status badge, View preview, sign out.
- **Fifteen screens**, every field mapping to `VendorListing`, all reads/writes through vendor-api (no
  direct store access in components): overview (status explained, 7-item checklist with progress and quick
  links, review-note callout, recent inquiries), business, category & services (inputs generated from
  `Category.fields`; venues get capacity/spaces/360 tour), locations, photos (`PhotoManager`: drag-drop +
  picker upload with simulated progress, ≥800px validation with clear rejections, reorder by drag and
  keyboard, alt text, bulk delete, pending chips), cover & card photos (`PhotoPicker` + live `VendorCard`
  and cover previews via the shared mapper), albums, films (file ≤8MB or link + poster), pricing (packages
  with units, starting price derived from the cheapest or set directly), FAQs, contact (phone marked
  never-public), inquiries (status chips, detail, WhatsApp reply link), preview (the real `VendorProfile`
  from the draft, pending media included, under a banner), submit (gated on the checklist), account
  (screen-only). Autosave (800ms debounce, Saving→Saved→error indicator, quota errors surfaced),
  beforeunload + nav-confirm dirty guard, skeletons and designed empty states throughout.
- **Shared mapper.** `src/lib/listing-view.ts` (`listingToSummary`/`listingToDetail` with a pending-media
  filter) now backs api.ts, the portal previews and the overlay — a vendor's saved data is exactly what the
  public site renders. `src/lib/upload.ts` simulates uploads (downscale to 1200px data URLs, 12px blur like
  scripts/photos.mjs).
- **Closing the loop.** `/vendors/[slug]` falls back to `DemoPublicProfile` for slugs unknown to the static
  dataset (store-published demo listings render through `VendorProfile`; known-but-unpublished slugs still
  hard-404); `/vendors` appends `DemoVendorCards` after the server grid. Both are marked demo-ware.
  `updateMyListing` diffs media while published into `pendingMediaIds`; /demo gained Request changes (with
  note), Approve N pending, and public links on published rows.
- **Verification.** Lint, typecheck, build (53 pages). A 34-check Puppeteer run as vendor@gmail.com: route
  guard, every screen filled (including a rejected undersized upload and ten real ones), autosave indicators,
  7/7 checklist, submit → in_review, /demo request-changes note round-trip, publish, the public profile and
  /vendors card showing exactly the entered data, a new photo pending (hidden publicly) then approved
  (visible), no 390px overflow, the slide-in menu. Round-4 public HTML checks all still pass. Screenshots in
  docs/screenshots/portal/ (overview, photos, pricing at 390 and 1440).

Decisions / gotchas:
- The demo overlay returns HTTP 200 with a client-side 404 for truly unknown vendor slugs (server cannot see
  the browser store); known unpublished slugs keep the server 404. The /vendors count line excludes demo
  listings. Both seams are documented in the contract and vanish with the backend.
- Stale `.next/dev` types after moving routes into the group break typecheck; delete `.next` once.
- In Puppeteer, clicks that depend on React state must be sequential ticks, and the pre-seeded demo
  cover/cards mean pickers toggle OFF on the first click.

Known gaps / next up:
- Admin "suspend account" and a real changes_requested flow for media-only edits; search/home overlay for
  demo listings; backend.

### 2026-11-16 · Round 4: data contract, vendor lifecycle, signup/login, /demo

Done:
- **Contract (`src/data/types.ts`).** `AccountStatus` (applied/approved/rejected/suspended), `ListingStatus`
  (draft/in_review/changes_requested/published/unpublished), `PriceUnit` (per_event/per_day/per_plate/
  on_request), `VendorAccount`, `VendorApplication`, `VendorListing` (structured team/yearsActive/travels/
  citiesServed/services/styles/categoryValues/packages/contact; admin-only status/featured/featuredOrder/
  verified), `Package`, `Contact` (phone never public), `VenueDetails`, `Inquiry`, `CategoryFieldDef`
  (per-category extra fields with filterable flags), and the two public shapes: `VendorSummary` (all lists)
  and `VendorDetail` (profile only). The old `Vendor`/`PriceLine`/keyFacts are gone.
- **Public api rewritten (`src/lib/api.ts`).** Every function mirrors one endpoint (docs/api-contract.md) and
  filters through one `published()` helper — **the published-only rule lives in the api, not in pages**.
  `listVendors` returns `Paged<VendorSummary>` with q/category/city (base or served)/minPrice/maxPrice/sort/
  page/limit plus category-specific field filters; price bounds skip per_plate and on_request listings.
  `getVendor`/`getVenue` → `VendorDetail`; `listFeatured`, `listSimilar`, `listCategoriesWithCounts`/
  `listCitiesWithCounts` (only values with a published vendor — they feed tiles, tabs, selects, navbar,
  search, gallery tabs), `listFilms`, `listGalleryPhotos`, `listWeddings`/`listArticles` (same paged
  pattern), `listAllCategories`/`listAllCities` for forms. The six copies of the card-mapping code are gone;
  `budgetToRange` gives the bands clear edges (<1L, 1–<5L, ≥5L).
- **Sample data.** 12 listings migrated; two unpublished on purpose (`kohl-and-rose` in_review,
  `baraat-collective` draft) so the rule is visible: they 404, appear in no list/search/gallery, and their
  wedding credits render as plain names (credits link only to published slugs). Bengaluru is covered via
  `citiesServed`. Cards show category and `formatPrice` ("From ₹1,50,000 per event", "₹2,200 per plate").
- **Mock store + vendor api.** `src/lib/mock-store.ts` (one localStorage blob, `saved.ts` pattern; the empty
  store seeds slim rows for the sample listings) and `src/lib/vendor-api.ts` (async, fetch-swappable):
  submitApplication (duplicate email rejected), login/logout, getMyAccount, getMyListing, updateMyListing,
  submitListingForReview, listMyInquiries, and the demo admin calls (approve creates the empty draft listing,
  reject with note, publish, unpublish, reset). `src/lib/demo-credentials.ts` (clearly marked, delete with
  the backend) makes vendor@gmail.com / 123456 always log into a pre-seeded approved account with a partly
  filled draft listing.
- **Signup + login + studio.** /list-your-business is one short form matching `VendorApplication` (business,
  category, base city, contact, WhatsApp, email, password, one work link, consent) with a success screen
  pointing at /login. /login checks the store; /vendor-studio renders by status via `StudioGate`: logged-out
  prompt, under-review, rejection note, suspended, or the approved shell (listing status chip, checklist
  derived from listing content, Submit for review). `StudioScreens` deleted (full portal next session).
- **/demo.** Noindex, linked from nowhere: applications (approve / reject-with-note) and listings
  (publish/unpublish) over the mock store, plus reset. The panel states the limitation: public pages are
  server-rendered from the static dataset, so demo status changes show in /demo and the studio only.
- **Also.** Vendors navbar panel compacted to ~300px (160px tiles, names beneath, same animation).
  `MaskedHeading` inserts a space between line spans ("Why couples choose Wedoura." reads correctly in text
  and accessible names). Homepage films section hidden while no clip exists. Profile sections render only
  with content; WhatsApp buttons hidden without a number. Audit script stale checks fixed (footer /faq,
  single-form signup, studio gate, Show more = 10, link-not-button).
- **Verification.** Lint, typecheck, build pass (8 vendor + 2 venue profiles prerendered; the unpublished two
  absent). HTML checks: unpublished vendors appear on no public page and 404; category filters
  (`?category=catering-cakes&cuisine=Coastal` → 1 vendor) and budget bands work server-side; headlines carry
  their spaces; /demo is noindexed. Browser flow: apply → /demo approve → login → studio draft → submit →
  in_review → publish/unpublish; applied sees "under review"; rejected sees the note; demo login works;
  wrong password errors. Panel screenshot in docs/screenshots/round-3/vendors-panel-compact-1440.png.

Decisions / gotchas:
- Wedding credits may carry unpublished vendors' names in story data (shown unlinked); the rule is about
  listings, links and lists, not erasing names from stories.
- The mock store's empty state *is* the seed (no write-on-read); `useHydrated()` gates studio/demo so
  signed-in screens never flash logged-out.
- Puppeteer note: text typed before hydration stays in the DOM while React state stays empty — drive React
  inputs with the native value setter + `input` event in scripts.

Known gaps / next up:
- The full studio portal: edit the listing (photos, about, packages, FAQs) through `updateMyListing`.
- changes_requested exists in the contract but /demo has no "request changes" button yet; suspension flow
  likewise contract-only.
- Real film clips, real 360s, logo; backend to replace api.ts internals, vendor-api.ts and the mock store.

### 2026-11-16 · Round 3: server rendering, hero, vendor profile, why band

Done:
- **Server rendering (step 10 follow-up).** Every list page now reads the `searchParams` prop in its server
  component, filters through `@/lib/api` and renders the cards as server markup: `/vendors` (filters, count,
  grid, `?show=` paging), `/blogs`, `/gallery`, `/honeymoon` (`?place=` detail), `/real-weddings` (all six
  stories) and the homepage featured grid (`?category=`). Root cause was `useSearchParams()` in client
  browser components inside `<Suspense>`, which bails static prerendering out to the fallback. The browser
  components (`VendorBrowser`, `BlogBrowser`, `GalleryWall`, `DestinationExplorer`, `WeddingBrowser`,
  `FeaturedTabs`) are gone. `UnderlineTabs` are real links; `FilterSelect`/`LoadMore` take the current params as
  props and patch the URL (`src/lib/url.ts` holds the hook-free helpers, `url-state.ts` the client hook for the
  saved/studio screens). These routes are now dynamic (ƒ) in the build, as expected.
- **FAQ answers always in the markup.** `Accordion` renders every panel and animates `grid-template-rows`
  instead of mounting on open. A `<noscript>` style in the root layout undoes the motion components' hidden
  initial states so the server HTML is visible without JS.
- **One set of markup per breakpoint.** `CategoryTiles` is a single list (snap rail → hover-widen row via a
  `--grow` variable). `WeddingsScroller` and `FilmsShowcase` render one copy: the carousel on the server and
  small screens, upgraded to the pinned variant from `md` through `useIsDesktop()` (`src/lib/media.ts`).
- **Hero, smaller.** New tokens `--text-hero` (≈42px at 390 → 80px cap), `--text-sublead` (18–20px),
  `--text-caption` (13px, hero quick links only, at the client's request), `--container-hero-search` (880px).
  The search bar is one 64px row, left-aligned under the headline.
- **Cards.** `VendorCard` is 4:5; grids are 2 / 3 (`lg`) / 4 (`min-[80rem]`) across on the homepage (capped at
  eight) and `/vendors`.
- **Vendor profile redesign.** Cover opener → key-facts strip → sticky subnav → a wide content column with a
  sticky price/Save/WhatsApp/compact-inquiry `<aside>` from `lg` (the same aside sits after the content on
  phones; `StickyActionBar` is now `lg:hidden`). Portfolio shows 12 with a "See all" expander (`PhotoGrid
  initialCount`; every photo stays in the HTML), albums are large covers, about has an `aboutPhoto`, pricing is
  three cards, FAQ has every answer. Films render only when a clip exists, so the section is hidden everywhere
  until clips land in `public/films`.
- **Data.** All 12 vendors have ≥12 portfolio photos, 3 albums (4–6 photos), 3 price lines, 4 key facts and an
  about photo, reusing p01–p46. Every "Sample copy / answer / story / article / pricing / film" marker is gone
  from data and UI; the footer note is the one remaining flag. Slugs lost their `sample` markers (7 vendors,
  6 weddings, 3 blogs, 3 film ids) with 308 redirects in `next.config.ts`; scripts updated.
- **Why band.** "Why couples choose Wedoura": three numbered points with title and sentence beside the tall
  haldi photograph (p35), `Reveal`/`ImageReveal` like the other sections.
- **Also.** `/faq` page (footer link works from every page); the signup step list is a plain `<ul>` so browser
  markers cannot double the written numbers; all four steps verified in the browser.
- **Verification.** Lint, typecheck, build pass. A scratch script fetched 15 pages as raw HTML (scripts and
  React comments stripped) and found every expected card, filter option, story and collapsed FAQ answer, no
  sample labels, and the four redirects. Screenshots in `docs/screenshots/round-3/` (hero, why, vendor profile
  at 390 and 1440): no console errors, no horizontal overflow.

Decisions / gotchas:
- Client components still server-render; the only bailout is `useSearchParams` on a statically prerendered
  route. Reading `searchParams` in the page makes the route dynamic, which is fine for in-memory data.
- When checking server HTML, strip `<script>` (the RSC payload carries props even for client-only content) and
  `<!-- -->` (React splits adjacent text nodes) before searching.
- Shortlists saved under old slugs in localStorage will drop silently (sample data only).

Known gaps / next up:
- Real film clips (the films section and a working player return automatically), real 360 photos, logo.
- The homepage films showcase still shows breathing posters; decide whether to hide it until clips exist.

### 2026-11-16 · Blog article layout

Done:
- **`/blogs/[slug]`** hero uses in-flow copy (no absolute overlap), stronger
  gradient, white standfirst band. Article column: static `Heading` (fixed
  MaskedHeading beside-text bug), prose-width figures with aspect-aware max-width
  + captions.
- **`src/data/blogs.ts`** expanded three posts with fuller copy and landscape /
  portrait inline photos at sensible sizes.

### 2026-11-16 · Hero search strip

Done:
- Removed visible **Where / Who** labels; pickers show **Anywhere** and **All
  vendors** on one line in a shorter `h-14` bar. Mobile sheets titled City /
  Category only.

### 2026-11-16 · Vendors filter strap

Done:
- **Filter strip UI.** Replaced native `<select>` in `FilterSelect` with custom listboxes (ported
  menus on desktop, bottom sheet on mobile). One open filter at a time via `FilterBar` context.
- **Shorter strap.** `min-h-14`, tighter `py-2` cells, compact count/Clear aside. Active filter uses
  ivory background. Real Weddings standalone city filter keeps a compact trigger + sheet outside
  `FilterBar`.

### 2026-11-16 · Search overlay + hero scroll

Done:
- **Search overlay** restyled to match the hero search bar: ivory field, bordered
  row (icon + input + Search button), suggestion panel and city/category cards.
- **Hero scroll jitter:** removed scroll-linked scale on the photo layer (was
  compounding with Ken Burns under Lenis); dropped vertical parallax on copy;
  eased opacity via a spring on scroll progress.

### 2026-11-16 · Hero gap + serif descenders

Done:
- **Hero white gap.** Navbar hairline (`border-b`) sat outside `h-nav`, so the header
  was 1px taller than `--nav-h` and heroes with `-mt-nav` left a white strip above the
  image. `h-nav` now lives on the `<header>` (border-box); the inner row is `h-full`.
- **Clipped “g” (Instrument Serif descenders).** Display/h1/h2 line-heights were ≤1.02
  and `<MaskedHeading>` clipped lines with `overflow-hidden`. Raised serif line-heights
  in `tokens.css`, gave mask lines `pb/mb` room for ~0.3em descent, and dropped
  `leading-none` / `leading-tight` overrides on serif titles (cards, search, albums, etc.).

### 2026-11-14 · Session 6: remaining pages, 360° tour, full audit (steps 7–10)

Done:
- **Pages, all on existing shared components.** /blogs (category tabs + ArticleCards) and /blogs/[slug]
  (prose column, large images, share, related); /gallery (uncropped wall, category filter, viewer with a
  "By {vendor}" link — PhotoGrid/PhotoViewer gained an optional per-photo `links` map); /honeymoon
  (PhotoTile grid, linkable `?place=` detail panel with highlights); /saved (Vendors | Stories tabs — the
  saved store now holds both kinds, `story:`-prefixed; StoryCard gained the save overlay); /list-your-
  business (pitch with a live example VendorCard + four-step `VendorSignupForm` with per-step validation
  and success screen); /login + /contact (`AuthForms`); /vendor-studio (`StudioScreens`: profile, cover
  picks, albums, films, pricing, sample inquiries, all URL-tabbed); /about, /privacy-policy, /terms
  (prose, marked sample); a designed full-bleed 404. `Placeholder.tsx` deleted — nothing placeholder-shaped
  remains.
- **360° tour.** Photo Sphere Viewer 5.15.1 (core + virtual tour + gyroscope), loaded only when "Step
  inside" is tapped on a still; arrows between three named spaces, a space strip, drag, gyroscope,
  full screen, fade transitions. Both venues have tour data. Imagery is three clearly captioned
  placeholder equirects in `public/360/` (README says what to supply).
- **Audit (docs/AUDIT.md).** `scripts/audit.mjs`: crawls all 35 pages at 1440 and 390 (status, title,
  overflow, image dimensions, console), exercises every interactive pattern, keyboard/focus, and a
  layout-shift probe — 37/37 pass, no console errors, CLS ≈ 0.0001 everywhere. Lighthouse: 100/100/100
  a11y/best-practices/SEO on home, profile and story; perf 77/80/86 under mobile throttling after fixes
  (hero SSR-visible first slide, zoom settles inward instead of growing the LCP element, covers at q75).

Known gaps / next up (also in AUDIT.md):
- Real equirectangular 360 photos, real film clips, client logo; backend to make forms live.
- Replace sample legal copy before launch.

### 2026-11-14 · Session 5: shared components, finished navbar, core pages (steps 4–6)

Done:
- **Component audit.** Every repeating pattern now exists exactly once, props- and data-driven; the homepage was
  refactored onto the shared set with no visual change. The system:
  - `cards/`: `VendorCard` (photo-cycling, save), `StoryCard` (large/small), `ArticleCard`, `PhotoTile`.
  - `browse/`: `Rail` (snap + hidden scrollbar + progress line + arrows), `UnderlineTabs` (URL-param driven,
    sliding underline), `FilterBar`+`FilterSelect` (desktop row / mobile `BottomSheet`), `LoadMore`,
    `VendorBrowser`, `WeddingBrowser`, `SavedList`.
  - `ui/`: `SaveButton`, `SectionHeader`, `Accordion` (replaces FaqAccordion), `EmptyState`, `Skeleton` +
    `SkeletonCardGrid`, `Breadcrumb`, `ShareButtons`.
  - `media/PhotoGrid`: uncropped masonry columns opening the shared `PhotoViewer`.
  - `profile/`: `VendorProfile`, `StickySubnav` (scrollspy), `StickyActionBar`, `InquiryForm`, `AlbumList`.
- **Shared behaviour.** `src/lib/url-state.ts` (`useParamState`, `useClearParams`): tabs, filters, sort and
  search all read/write URL query params — states are linkable, back works. One saved store feeds every save
  button, the navbar count and /saved. Filter/tab swaps crossfade (0.25s) with a skeleton when pending; every
  list has a designed empty state.
- **Navbar finished.** Active-page underline (was already in), Saved live count, and search with live
  suggestions (vendors → profile, cities and categories → filtered /vendors) from a `getSearchIndex()` data
  call, keyboard navigable; submit still lands on /vendors?q=.
- **Pages.** /vendors (sticky filter bar: category/city/budget/sort, result count, 4-across grid, load more,
  bottom-sheet filters on phones; category and city views are the same page with params); /vendors/[slug]
  (full-bleed cover, scrollspy subnav, uncropped portfolio with viewer, albums as own sequences, films, about
  + key facts, pricing, FAQ, validated inquiry form with success state, sticky price/Save/WhatsApp/inquiry
  bar, similar-vendors rail); /venues/[slug] (same profile + capacity, spaces tiles and a 360° placeholder;
  /vendors/[venue] redirects here); /real-weddings (featured story, style tabs + city filter, grid, load
  more); /real-weddings/[slug] (parallax opener, chapters with photographs at mixed sizes, the film when
  linked, "The team" credits linking to profiles, share buttons, more-stories rail); /saved.
- **Data.** `startingPriceINR` on all vendors (budget bands under ₹1L / ₹1–5L / over ₹5L), `style` + optional
  `filmId` on weddings, 3 new stories (6 total, all cities covered), api gains q/budget/sort filtering,
  `getSimilarVendors`, `getWeddingStyles`, `getSearchIndex`, `getFilm`.
- **Verification.** Lint, typecheck, build pass (39 static pages). `scripts/screenshots-core.mjs`: 6 full-page
  screenshots in `docs/screenshots/core/` plus 12 behaviour checks (URL filters, select→URL, save→navbar
  count, subnav, viewer, search suggestions) — all pass, no console errors, no horizontal overflow.

Decisions / gotchas:
- Next's image-optimizer cache (`.next/cache/images`) survives rebuilds and served session-2 photos for reused
  filenames (p04/p07/p14). Deleted once; noted in CLAUDE.md.
- /vendors stays a static page; filtering runs client-side over the full sample set with the URL as the source
  of truth. Swap the inner filtering for an api/server call when the backend lands.
- Venue vendors prerender only under /venues/[slug]; /vendors/[slug] redirects on demand.
- Profile scrollspy falls back to the first section near the top of the page.

Known gaps / next up:
- Step 7: blogs, gallery, honeymoon and the simple pages (ArticleCard and PhotoGrid are ready for them).
- Step 8 forms (vendor signup, login, studio); reuse `InquiryForm` patterns.
- Real 360° embed decision for step 9; real film clips still pending.

### 2026-11-14 · Session 4: design overhaul (type, layout, motion) — homepage v2

Done:
- Typography: Instrument Serif replaces Cormorant (regular weight, tracking −0.02em, display up to 120px,
  section titles up to 72px); DM Sans replaces Jost (400, 500 for emphasis; body 17/18px). Nothing under 14px;
  nav links 15px; labels 14px with reduced tracking; muted text darkened to #4A4640. Container is 1680px with
  24→40px gutters; photo bands use the 1920px near-full-bleed container. Styleguide copy updated.
- Homepage v2, photo-dominant, one headline per section: crossfading three-photo hero with slow zoom, line-mask
  headline, search and category quick links, content easing back on scroll; six full-width category tiles that
  widen on hover (snap carousel on phones); featured vendors as category tabs (sliding underline) over a
  near-edge grid of 3/4 cards with save buttons and hover photo-cycling; real weddings as a pinned horizontal
  scroll with a progress line (swipe carousel on phones/reduced motion); films dark section where the first
  film grows to near full-screen while pinned; six-city photo mosaic with uneven tiles; slim three-line Why
  band; three large blog cards; FAQ; List-your-business band.
- Motion: `MaskedHeading` (line-by-line mask reveal), `ImageReveal` (clip-path wipe + settle), `RailProgress`
  (thin line replacing hidden scrollbars, `no-scrollbar`), `link-draw` underline draw-in; transform, opacity
  and clip-path only; carousels/static fallbacks under reduced motion.
- Data: 5 new sample vendors (12 total, every category ≥2); "(sample)" stripped from names, prices, couples and
  film titles (the footer note remains); the remote flower clip removed — films are poster-only (`previewSrc`/
  `fullSrc` empty, components hide the player and let the poster breathe) until real clips land in
  `public/photos/incoming`.
- Bug fixed during verification: `FilmPreview`'s `sr-only` figcaption (absolutely positioned) resolved against
  the page root because the figure was unpositioned, silently widening the root scroll area by 277px at 390px.
  The figure is now `relative`, and `overflow-x: clip` on html/body guards against rail leaks without breaking
  `position: sticky`.

Decisions:
- Pinned sections render their desktop variant only from `md` and fall back to carousels under reduced motion.
- Full-page screenshots flatten the pinned sections into blank stretches; that is a capture artifact, not a
  layout gap. This session captures only `docs/screenshots/home-v2/home-full-{390,1440}.png` by design.
- Old home components (CategoriesShowcase, VendorRail, WeddingsEditorial, FilmsBand, CitiesIndex) deleted.

Known gaps / next up:
- Step 4, the vendor profile; `/vendors` must read `category`, `city` and `q`.
- Real film clips and the client's logo; restyle pass over the inner placeholder pages with the new type.
- The screenshot suite's non-home checks still reference v1 behaviours (vendors-panel capture etc.) and should
  be re-run and pruned next session.

### 2026-11-14 · Session 3: photographs, copy, git hygiene and the homepage

Done:
- Git: the three local commits were rewritten to remove the Claude attribution trailer (nothing was pushed;
  authorship unchanged). `.claude/settings.json` sets `includeCoAuthoredBy: false`, and CLAUDE.md now says
  Claude never commits or pushes; the user does both.
- Photographs: all 17 generic placeholders replaced with 46 Indian wedding photographs (p01–p46) from Unsplash
  and Pexels, each reviewed before use: ceremonies (mandaps, pheras, haldi, Bengali rites), portraits, decor,
  venues (fort and palace courtyards, poolside, seaside) and details (mehndi, jewellery, garlands).
  `alt.json` entries are now `{ alt, credit }`; `scripts/photos.mjs` passes `credit` through and `Photo` has an
  optional `credit` field. Sources and licences are tabled in `public/photos/README.md`. All sample data
  re-pointed to fitting photos (venue vendor gets venues, decor gets mandaps, and so on); the Iceland honeymoon
  destination became Rajasthan to fit the photo set.
- Copy: every visible line rewritten in a plain, warm voice for couples. "The work, seen whole", "Made for
  your phone" and similar design-language lines are gone from the hero, promises, footer, metadata and
  styleguide. Promises are now: see the real work first; talk to the person, not a desk; no made-up numbers.
- Homepage (step 3), ten sections, each with its own composition: full-screen hero with a bottom-left headline
  over a corner gradient (focal point per photo via `objectPosition`), a Where/Who/Search bar docked at the
  hero's base routing to `/vendors?city=&category=`, and a small scroll cue; categories as a serif index that
  crossfades a photograph on hover/focus (snap-scroll cards on phones); featured vendors as a drag-and-snap
  rail of triptychs with arrow buttons from `md`; real weddings as one cover story (parallax, headline
  overlapping the image edge, photographer credit) plus two offset stories; a films band on ink (the one dark
  section) with previews that play muted in view; cities as a serif list with a pointer-following photo
  (two-column grid on phones); Why Wedoura as three numbered statements beside the haldi photograph with a
  caption and credit line; the blog as a hairline editorial list; an FAQ accordion (`id="faq"`, smooth
  height animation, first use of `getSiteFaq`); and a full-width List-your-business band.
- Motion: Lenis 1.3.27 smooth scrolling driven from Motion's frame loop (`SmoothScroll` in the root layout);
  Lenis ≥1.3.26 disables itself under reduced motion, `anchors: true` keeps `/#faq` working. Reveals stagger
  inside sections; parallax only on the wedding cover; `--text-mega` token added for the footer's oversized
  WEDOURA wordmark, which now closes the page.
- Screenshots: `scripts/screenshots.mjs` gained a home session (full pages at 390/1440 plus one capture per
  section into `docs/screenshots/home/`, overflow and FAQ checks). Page loads now wait for `load` instead of
  `networkidle0` because the sample film URL can hold connections open. 43/43 checks pass, no console errors.

Decisions:
- Hero photo is p23 (palace terraces, quiet sky top-left) with `objectPosition "64% 38%"`; legibility comes
  from a bottom-up gradient plus a left-edge gradient rather than one full-frame wash.
- Photos are served at 2000px on the long edge, JPEG quality 80 (mozjpeg), portraits capped at 2400px tall.
- Films still use the CC0 flower clip for preview and full film; posters are now venue photographs, so the
  playing preview will not match its poster until real clips arrive.

Known gaps / next up:
- Step 4, the vendor profile. `/vendors` (step 5) must read `category`, `city` and `q` — the hero search,
  vendors panel, cities and categories sections all link with those params.
- Real film clips (about 10 s, local files); logo file from the client.
- The styleguide still shows the old card samples; refresh it when components settle.

### 2026-11-14 · Session 2: foundation fixes and site chrome

Done:
- Part A: body text Jost 400 under `md`, 300 above. Gold removed from all text (labels, section numbers); it is
  now marks, rules and icons only, and the styleguide says so. `<CardRow ratio>` added: every card in a row shares
  one aspect ratio, inherited by `<PhotoCard>`; galleries keep mixed ratios. Container verified centred at 1920px
  (1360px wide, equal margins); a `container-wide` (1600px) variant exists for photo bands.
- Navbar: sticky, transparent with white text over `data-nav-dark` heroes (CSS `:has()`), solid white with a
  hairline once scrolled, hides on scroll down and returns on scroll up, all 0.3s on the Wedoura easing.
  Text wordmark in the serif with wide tracking, swappable for a logo file in `Wordmark.tsx`.
- Vendors panel: six category photo tiles plus See all vendors. Opens on hover (mouse only) and click;
  ArrowDown and Tab enter it; Escape closes and refocuses the button; closes on outside click and focus-out.
- Search overlay: large input with cities and categories as quick links; routes to `/vendors?q=`, `?city=`,
  `?category=`. Focus-trapped, Escape closes and returns focus.
- Mobile: wordmark + menu button; full-screen menu with large serif links rising in sequence, the six
  categories, search, saved, login and List Your Business; fixed bottom bar (Home, Vendors, Real Weddings,
  Saved) with active state, count badge and safe-area padding (`viewportFit: cover`).
- Footer with the three link columns, social icons, copyright and a sample-content note.
- Temporary homepage (full-screen hero + five tall sections) and placeholder pages for every route in the
  brief, dynamic ones prerendered from the sample data with 404s for unknown slugs.
- `scripts/screenshots.mjs` captures `docs/screenshots/*` at 390 and 1440 and runs 19 behaviour checks
  (hide/show on scroll, hover/keyboard/Escape for each panel, focus return, reduced motion, overflow, 44px targets,
  container centring). All pass with no console errors.

Decisions:
- Shortlist store (`src/lib/saved.ts`) is localStorage + `useSyncExternalStore`; the count shows only when > 0.
- Saved and List Your Business are desktop-only in the top bar; on phones they live in the menu and bottom bar.
- Social links point at the networks’ home pages until the client gives handles.
- Dev indicator badge appears in dev-server captures; final screenshots are taken from `next start`.

Known gaps / next up:
- Step 3, the real homepage: hero with where-and-who search, featured vendors with three photos each, real
  weddings cover + two, films row, browse by city, promises, blog, FAQ, List your business band.
- Vendors panel tiles use `?category=` links; the `/vendors` page (step 5) must read `category`, `city` and `q`.
- Logo file from the client; more Indian wedding placeholder photographs.

### 2026-11-14 · Session 1: foundations

Done:
- Scaffolded Next.js 16.4.6 (App Router, Turbopack, `src/`, TypeScript, ESLint flat config), Tailwind 4.3.3 via
  `@tailwindcss/turbopack`, Motion 14.14, React 19.3. Git initialised on `main`.
- Extracted the three client mockups into `docs/reference/extracted/` (markup, CSS, JS, `tokens.md`) with a
  rerunnable script. Originals were never read whole.
- Design tokens in `src/styles/tokens.css` (brief values; Tailwind namespaces reset so only Wedoura tokens exist),
  fonts via `next/font` (Cormorant Garamond 300/400 + italic, Jost 300/400/500), base styles in `globals.css`.
- Data layer: `src/data/types.ts`, sample content (6 categories, 6 cities, 7 vendors incl. one venue, 3 real
  weddings, 3 blog posts, 4 destinations, 3 films, FAQ, promises), generated `photos.ts` with real dimensions and
  blur placeholders, and `src/lib/api.ts` as the only data entry point (ESLint rule enforces it).
- Base components: Heading, Label, Text, Button, Hairline, Container, Section, Photo, PhotoCard, FilmPreview,
  MotionProvider, Reveal, Parallax, PageTransition (root `template.tsx`), PhotoViewer.
- `/styleguide` showing colour, type, spacing, buttons, photo cards and all five motion patterns.
- `CLAUDE.md` and this file.

Decisions:
- Cache Components and React Compiler left off for now (static sample data; revisit in the polish pass).
- 17 placeholder photographs from Unsplash in `public/photos/` (Unsplash licence, not for production). Only two
  show Indian weddings; the rest are generic. Replace before any client review.
- Sample film clip is the MDN CC0 `flower.mp4`; real previews should be about 10 s, muted, in a local folder.
- Page transitions use a Motion fade through `template.tsx`, not React ViewTransition yet.
- Verified at 390px and 1440px with headless Chrome: no horizontal overflow, no console errors. On this machine
  port 3000 is held by another process, so `next dev` runs on http://localhost:3001.

Known gaps / next up:
- Step 2: Navbar (Vendors mega-menu with six categories, centre logo, search, Saved, List Your Business),
  mobile bottom bar, footer. Needs a Wedoura wordmark or logo asset from the client.
- More Indian wedding placeholder photographs; a venue 360 asset or embed decision for step 9.
- `/saved` will need a small client store (localStorage) in step 7.
