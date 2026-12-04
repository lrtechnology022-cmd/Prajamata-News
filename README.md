# à¬ªà­à¬°à¬œà¬¾à¬®à¬¤ Prajamata â€“ News website & E-Paper

Odia news website for Prajamata with a daily **e-paper** reader (PDF with zoom), news and blogs with photos, and a
newsroom panel for **Super Admin / Admin / Publisher / Content Writer**.

Built with Next.js 16, React 19, Tailwind CSS 4 and PDF.js.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
# or production
npm run build && npm start
```

On the first visit to **/admin** you are asked to create the **Super Admin** account. After that, the
Super Admin adds the other staff from **Staff & roles**.

## What readers get

| Page | What it does |
|---|---|
| `/` | Lead story, top stories, today's e-paper, latest news, a block for each category, breaking-news ticker |
| `/epaper` | Latest edition plus archive by month, with a date search |
| `/epaper/[id]` | E-paper reader: zoom in/out (buttons, Ctrl + mouse wheel, pinch on phones, double-click/double-tap), drag to move around, page thumbnails, page number box, â† â†’ keys, swipe on phones, full screen, PDF download, previous/next day |
| `/news/[id]` | News or blog with main photo, body text, embedded photos and YouTube videos, photo gallery with full-screen viewer, tags, share (WhatsApp, Facebook, X, copy link), related news |
| `/category/[slug]`, `/search`, `/about`, `/contact` | Category pages, search, and pages filled from Website settings |

## Newsroom roles (`/admin`)

| Role | Can do |
|---|---|
| **Super Admin** | Everything, including adding or removing Admins and other Super Admins |
| **Admin** | Upload e-paper PDFs, publish news, manage categories, website settings, and add Publishers and Writers |
| **Publisher** | Review news, edit it, publish or unpublish it, send it back to the writer with a note, mark it as the lead story or breaking news |
| **Content Writer** | Write news and blogs with photos, then send them for review. They see only their own work and cannot change it after it is published |

How a story gets published: the **Writer** saves a draft, then sends it for review. The **Publisher** either
publishes it or sends it back with a note, and the writer sees the note on their dashboard.

## E-paper upload

Admin â†’ **E-Paper (PDF)**: drop the PDF, choose the date and edition name, and click **Upload**. The browser
reads the PDF, makes a cover picture from page 1, and uploads the file in 3 MB pieces (up to 300 MB). This keeps
large newspapers within hosting upload limits, and a failed piece is retried. Editions can be hidden, published,
re-dated or deleted.

## Where the data lives

All data goes through `src/lib/storage.ts`:

- **On Netlify:** [Netlify Blobs](https://docs.netlify.com/blobs/overview/) (built in, no database to set up).
- **Locally:** the `.data/` folder. It is git-ignored; delete it to start fresh.

Set `STORAGE=fs` or `STORAGE=netlify` to choose one yourself.

Login sessions are signed cookies. If the `AUTH_SECRET` environment variable is not set, a random secret is
created once and kept in storage. Passwords are hashed with scrypt.

## Deploying to Netlify

`netlify.toml` is ready. Connect this GitHub repo to a Netlify site (or use the same GitHub Actions workflow as the
other L R Technology projects), and then:

1. Optionally set `AUTH_SECRET` (any long random string) in Site settings â†’ Environment variables.
2. Deploy, open `https://<your-site>/admin`, and create the Super Admin.

## Project layout

```
src/app/(site)/          public website (home, news, category, e-paper, search, about, contact)
src/app/admin/           login, first-time setup, newsroom panel (panel)/â€¦
src/app/api/             auth, admin APIs (articles, media, e-papers, users, categories, settings), public media & e-paper files
src/components/site/     header, nav, ticker, cards, e-paper viewer, gallery, share buttons
src/components/admin/    sidebar, article editor (rich text), photo pickers, e-paper manager, users, categories, settings
src/lib/                 storage, data access, auth & roles, sanitising, formatting, PDF helpers
public/                  logo-green.jpg (live logo, #008000), logo-red.jpg and logo-blue.jpg (originals) (pdf.worker.min.mjs is copied here on install/build)
```

> This folder is inside OneDrive. If `npm run build` fails with an `unlink`/`EPERM` error, delete `.next` and build
> again, or pause OneDrive sync.
