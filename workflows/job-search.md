# Workflow: Job search (Creative Director / AI Creative Director, $130K+)

## 1. Trigger
- **Weekly, Monday:** search for new roles and pick the week's 3.
- **Any time:** "build the package for <company>", "draft the follow-up for <company>".
- **Daily glance:** the [Job Search Board](https://claude.ai/artifact/BBZEyugRy1iERALVErxde3) shows what's due.

**Source of truth (from Dec 10, 2026): the Job Search Board.** Every role, its status,
contacts, touchpoint, positioning, first message and checklist live in the board's
database (`roles` and `checks` collections). The Google Sheet is a frozen archive; don't
update it unless Ben asks for an export.

## 2. Steps
1. **Find (Claude).** Search for Creative Director, AI Creative Director, Head of Creative,
   Director of Brand/Creative, and Principal roles. Keep a role if the top of its posted base
   range is $130K+ (Ben lowered it from $150K on Dec 17 to find better cultures) (no posted salary = "unknown", kept). Remote US, or hybrid/on-site DFW.
   Score fit 0-100 and give an A/B/C priority, same as earlier rows.
   **Second lane (Ben, Dec 22): content- and enablement-heavy product marketing.** Also search
   Product Marketing Manager (when the posting is mostly content, webinars, enablement),
   Partner/Channel Marketing, Sales Enablement and Content Marketing Lead roles. Pay floor for
   this lane is **$150K+** (top of the posted range). Same fit floor and culture bar. Skip
   strategy-heavy PMM (pricing, research, technical/dev audiences) and roles asking 8+ years in
   a specific industry. Tag board rows `lane: "Product marketing / content"`.
   **Fit floor: 70.** Anything scored under 70 is set to Closed on the board (Ben's rule, Dec 10). Roles below the pay floor are marked
   "Below pay floor". Add each role to the board
   (stage "found").
   **Design headroom (Ben, Dec 11).** Rate how much the company's site and work could use
   Ben's help: High (dated or inconsistent), Medium (good base, gaps in system/consistency),
   Low (already excellent). Write it in `designHeadroom` with a one-to-two-line `designNote`,
   and say when it's rated from the posting because the site couldn't be opened. Low is not a
   reject: pitch enhancement and scale (systems, AI production) instead of repair.
   - Limits: LinkedIn and most company sites are blocked from this environment, so the search
     runs through web search and job aggregators. Ben's LinkedIn alerts cover the gaps.
   - Boards that read well (Dec 17): builtin.com search pages (`builtin.com/jobs/remote?search=...`;
     the job's JSON-LD gives the date and allowed countries), the Builtin city sites, remotive.com
     (each job page lists more creative director jobs) and hirify.me (often archived; check the
     banner). Fetch them with curl from Bash. The web-fetch helper may not see newly allowed hosts.
     These block automated readers with their own 403 or challenge page, whatever the network
     allows: theladders.com, dailyremote.com, weworkremotely.com, himalayas.app, glassdoor.com.
2. **Pick 3 (Ben).** Choose the week's strongest A roles. Claude moves them to "building" on the board.
3. **Build (Claude)**, in `job-search/<company-slug>/`:
   - `content.json`: tailoring for this role (see rules below), plus the cover letter text
     and a `gaps` list for Ben.
   - `node job-search/build.js job-search/<slug>` writes the designed resume PDF, the
     plain-text ATS resume and the cover letter PDF.
   - Every resume and cover letter for a role with a sample page gets a QR code + "See the
     curated portfolio for this role". Set `"portfolio": {"url": "<artifact link>",
     "display": "<short link>"}` in content.json. The QR and the printed text both use the
     short link (it redirects to the artifact), so a scan and a typed link behave the same. If display is missing, the build creates
     ben-santiago.s.gy/<slug> through Short.io (`job-search/shortlink.js`) and saves it.
     The Short.io key is a network secret on the cloud environment (host api.short.io),
     never in the repo or chat. The ATS text gets the
     URL as a line. Ben shares the artifact (anyone with the link) before he submits. Resumes stay in Ben's own brand;
     only the sample page takes on the company's brand.
   - A roles get an interactive **sample-work page** (replaces the spec PDF):
     1. Brand capture: `node job-search/brand-capture.js <company-url> job-search/<slug>`
        saves screenshots + `brand/brand.json` (colors, fonts, type sizes, CSS variables).
        Each new site needs its hosts added to the environment (one approval prompt).
     2. Write `job-search/<slug>/sample.json` (copy `job-search/point/sample.json`):
        brand tokens, the posting's asks → what Ben would build, 3-4 samples
        (kinds: adset, postcard, landing, brandsheet, emails, deck), measurement loop
        and metrics, 30-60-90, AI helps/craft wins, proof rows from base.json, CTA.
     3. `node job-search/sample.js job-search/<slug>` writes `page/` (for upload) and a
        single-file `Ben_Santiago_<slug>_preview.html`, plus `image-prompts.md`.
     4. Images (Claude, via the Magnific connector, Ben's Dec 11 OK): read the brand capture
        for its real image language first (gradients, motifs, how people are shot). Write
        prompts with one shared style block, generate 2-3 options each into a Magnific
        project "Job Search · <Company> concept" (Nano Banana 3, 2K), review every option,
        re-shoot anything that looks like stock, and save picks to `<slug>/images/<id>.jpg`
        (full-res from pikaso.cdnpk.net). The image model never draws text, logos or UI.
     5. Ad copy goes on as a live creative layer: add `creative` to each ad variant in
        sample.json (headline with one *accent* word in the brand's type, kicker, sub,
        channel labels, a glass UI card, logo position). Rebuild, then
        `node job-search/ads.js <slug>` exports each ad as a 1080px PNG to `<slug>/ads/`.
        ads.js also runs a design rag check (warns `RAG`): no one-word line anywhere and a last
        line at least 35% of the widest. Fix every warning by rewording or resizing, then
        check every PNG by eye (logo size, text collisions, buttons inside cards).
        Emails keep their headline as live text under the image, as real emails should.
        Missing images show as labeled placeholders.
     Rules: the whole page wears their brand, but the header signature and the orange
     "Let's talk" are Ben's; their logo only inside mockups; licensed fonts are swapped for
     free look-alikes (sample/fonts); every page carries the not-affiliated disclaimer; copy
     in regulated categories is marked draft pending their legal; metrics are what Ben
     would track, never promised results. Claude publishes the page as a private artifact;
     Ben switches it to "anyone with the link" himself when it's ready. Budget: ~4 hours of Ben's time per company.
   - Older spec PDFs: `node job-search/render.js job-search/<slug>/spec.html <out>.pdf`.
   - Every render warns if content runs into the footer. Fix it before calling it done.
   - No orphans or widows, anywhere (Ben's rule). `job-search/textcheck.js` glues the last two
     words of every text block and adds CSS text-wrap; build.js, sample.js and render.js run its
     check automatically (pages at 1280/820/390px). Any `ORPHAN` line in the output gets fixed
     before the asset ships. Check a page by hand: `node job-search/textcheck.js <file.html>`.
   - Final files go to Google Drive: `Job Applications/<Company>/` (Job Applications folder id
     1qKdMEaNuLzUa43C3n1JqRFMXFVDKFmFi): resume PDF, cover letter PDF, ATS .txt, offline sample
     page .html, image prompts. Upload by file reference, never typed base64. Re-upload after rebuilds.
     Standing rule (Ben, Dec 11 2026): when re-uploading a company's files, trash the copies they
     replace without asking. This covers only superseded copies of files Claude uploaded to
     Job Applications/<Company>/; any other Drive delete still needs Ben's OK.
4. **Contact (Claude names the title, Ben confirms the person on LinkedIn).**
5. **Apply (Ben).** Ben submits and tells Claude; Claude moves the role to "applied" on the board with a day-7 due date.
6. **Follow up.** Day 7: short note. Day 14: send the sample-work page (or spec piece). Then mark it cold.
   Claude drafts each message in `job-search/<slug>/`; Ben sends.
7. **Update the board only.** One db_write (merge) per change on the board artifact.
   Each role doc holds: company, role, salary, location, fit, priority, stage, dueDate,
   nextStep, link/apply, contacts [{name,title,why,source}], touchpoint, positioning,
   firstMessage (under 300 characters for a LinkedIn note), optional steps. Ben's ticks
   are in `checks/<roleId>`; read them (db_list) before changing a role's steps.
   Contacts come from public sources only and are named with their source; Ben confirms
   each person on LinkedIn before sending anything.

### Tailoring rules (resume)
- May change: headline (aimed at the target title), summary, bullet order and emphasis
  (`jobBullets`), the 4 sidebar stats (`impactPick` from `impactBank` in base.json), the
  Tool Routing box, and whether page 3 is included.
- Page 3 ("AI Creative Systems: Selected Work & Results") only for AI-heavy roles.
- Never changes: job titles, employers, dates, degrees.
- **Never adds** a number, tool or result that isn't in `job-search/_template/base.json`.
  If the role needs something Ben doesn't have, it goes in `gaps` for him to answer.
- Cover letter: one page, simple, same header and type as the resume.

## 3. Inputs
- Master resume content: `job-search/_template/base.json` (from Ben's 2026 resume PDF + ATS text).
- Design: Ben's resume system (Poppins + Inter, orange #F7941D, warm gray #F4F2EE sidebar),
  fonts and headshot in `job-search/_template/assets/`.
- Data: the Job Search Board's database. Archive: the **Job Search Tracker** Google Sheet (tabs: Applications, Opportunities,
  Local DFW, Wildcards). The older "Job Search Master Tracker" was merged in on Dec 8, 2026
  and is retired.

## 4. Output and "done"
Per role: resume PDF, ATS .txt, cover letter PDF, spec PDF (A roles), drafted follow-ups,
a board card. Done = Ben has read each piece and nothing overflows.
PDFs live in the repo; Ben uploads them to Drive himself (large uploads through the Drive
connector are slow and costly).

### Closing a role
Ben can update or close any role on the board himself (Update → stage / next step, or
Close with a reason: Listing removed, Culture red flag, Rejected by them, Pay or level too
low, Not a strong fit, I withdrew, Other). Closed roles keep their reason and date and can
be reopened. Every role gets a culture check (recent Glassdoor/Blind reviews) before any
building; a red flag closes it.

**Culture bar (Ben, Dec 17): extremely picky.** Culture now outranks pay. Check Glassdoor,
Indeed, Blind, Comparably and news before a role goes on the board, not just before building.
Weigh the last 4-6 months most. Any of these is a red flag and the role is closed (or never added):
- A pattern of recent reviews (2+ in the last 6 months) naming toxic leadership, burnout,
  micromanagement, fear, favoritism, or "the culture changed".
- Layoffs or a reorg in the last 6-12 months, or reviews describing a churning team.
- Overall rating under 4.0, or under 75% would recommend, or a falling trend.
Too few recent reviews to judge is "unknown": say so and don't build until Ben decides.
A yellow flag is no longer built by default; Ben decides.

## 5. Judgment calls (Ben)
- Which 3 roles each week.
- Whether any tailored claim is fair to defend in an interview.
- Who the contact is, and the final wording of anything sent.

## 6. Never do
- Submit an application, send a message or email, or connect on LinkedIn for Ben.
- Invent statistics, quotes, tools, titles or results.
- Delete roles from the board (set stage to Closed instead).

## 7. Examples
- `job-search/_template/Ben_Santiago_Resume_master.pdf` (the untailored master).
- `job-search/engine/` (spec piece + networking plan for a closed role).
