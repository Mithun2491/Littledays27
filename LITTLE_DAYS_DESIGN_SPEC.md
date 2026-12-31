# Little Days — Product & UI/UX Design Specification

**Version:** 1.0 | **Edition:** 2027 | **Platform:** Responsive PWA

**Tagline:** Make room for what matters.

## 1. Product vision

A customizable digital personal organizer combining a traditional printed diary, address book, annual calendar, daily planner, digital notebook and productivity tools. Provide book-style page navigation as well as direct navigation.

## 2. Visual identity

Cozy, cute, editorial and mature. Preserve the approved reference boards. Avoid generic AI dashboard layouts, excessive gradients, glass effects, yellow-tinted neutral backgrounds and excessive rounding. Use optional illustrations and stickers, restrained shadows, fine borders and meaningful whitespace.

## 3. Themes

| Theme | Palette (background to ink) |
|---|---|
| Cloud Slate | #F6F8FC, #E3EAF4, #AFC3D7, #5B7C9A, #1F2D30 |
| Midnight Ink | #202322, #303B36, #66735E, #B4A078, #F0EDE5 |
| Olive Garden | #E8EBDD, #CFD6C1, #A7B398, #78886A, #354338 |
| Rosewood | #F0E3DE, #DABBB3, #BD9290, #91686C, #563A3B |
| Blue Hour | #E6EAF0, #C8D2DF, #8EA5BC, #526D89, #293B53 |

Define semantic tokens for surfaces, text, borders, actions, focus, selection, errors, success and charts. Validate WCAG AA contrast; palette swatches are not automatically accessible text/background pairs. Persist theme and accent settings. Cloud Slate must remain crisp and distinct from Blue Hour.

## 4. Typography

Exactly nine selectable families:

- Handwriting: Caveat, Kalam.
- Main: Manrope, DM Sans, Instrument Serif, Fraunces, Space Grotesk, Noto Sans KR, Noto Sans Tamil.

Default: Instrument Serif headings, Manrope body, Caveat accents. Independent heading/body/handwriting selection, size, weight, spacing and line height. Load optimized licensed fonts with script-specific fallbacks and offline support. Test Korean and Tamil rendering. Use readable numerals for calendar and finance.

| Role | Desktop | Mobile |
|---|---:|---:|
| Display | 52px | 38px |
| H1 | 38px | 30px |
| H2 | 28px | 24px |
| H3 | 22px | 20px |
| Body | 15px | 15px |
| Small | 13px | 12px |

## 5. Navigation and screen inventory

Desktop collapsible sidebar; tablet adaptive navigation; mobile bottom navigation with More menu. Include cover, profile, three contact views, annual calendar, monthly pages, daily pages, dashboard, tasks, goals, habits, journal, notes, focus, expenses, memories, stickers, AI assistant, appearance, account and billing. Provide page index, bookmarks, previous/next and jump-to-date. Page transitions must respect reduced motion.

## 6. Cover and personal profile

Customizable cover with planner title, year, owner name and optional photo. First inside page contains full name, preferred name, photograph, DOB, calculated age, optional gender and blood group, nationality, languages, occupation, company/institution, primary and alternate email and phone, address, city, district, state, PIN, country, website, portfolio, emergency contact, optional medical information, custom fields and notes. Editable, validated, printable and exportable to PDF. Sensitive fields optional and private by default. Never automatically share with AI.

## 7. Contact directory

Three initial contact pages/views: Personal, Professional, Important; allow additional pages as records grow. Each contact supports name, nickname, photo, phone, alternate phone, WhatsApp, primary/secondary email, Instagram, Facebook, LinkedIn, X, YouTube, custom social links, company, job title, birthday, anniversary, address, category, favorites and notes.

Implement CRUD, search by name/phone/email/social ID/company, filters by category/company/birthday month/favorites, A–Z and Z–A sorting, newest/oldest sorting, pagination (10/20/50), total count, duplicate detection and import/export. Apply filtering and sorting before pagination. Mobile uses accessible contact cards instead of squeezed tables.

## 8. Annual and monthly calendar

Generate all 365 dates of 2027 programmatically. January 1 is Friday. Support year/month/week/day views, previous/next, today, date picker, events, birthdays, recurrence and reminders. Clicking a date opens its daily page.

| Month | Accent |
|---|---|
| January | Ice blue |
| February | Lavender |
| March | Mint |
| April | Peach |
| May | Spring green |
| June | Sky blue |
| July | Teal |
| August | Coral |
| September | Earth brown |
| October | Amber |
| November | Plum |
| December | Winter blue |

Monthly accents must not tint the entire application. Allow customization. Distinguish weekends, government holidays, bank-only holidays, cultural observances and personal events using labels/icons as well as color. Default region India/Tamil Nadu and timezone Asia/Kolkata. Verify official 2027 Tamil Nadu government holiday notifications and applicable Indian holidays before seeding; retain source, jurisdiction and version. Use a verified Tamil calendar dataset for Tamil month/date labels; do not invent observances. Support overlapping holiday labels.

## 9. Daily planner

One logical page per date, generated on demand. Date and weekday, priorities, hourly schedule, appointments, tasks, reminders, habits, water/wellness, mood, notes, photos and stickers. Previous/next/today/jump navigation. Link tasks and events to shared records to avoid duplicate state. Support printing and PDF export.

## 10. Notes Studio

Unlimited notebooks and pages subject to disclosed storage limits. Paper styles: blank, ruled, wide/narrow ruled, dotted, grid/graph, Cornell, checklist, journal, music staff and custom templates.

- Rich text: headings, fonts, sizes, colors, highlights, bold, italic, underline, strike, alignment, indentation, lists, checklists, quotes, tables and links.
- Images: upload, insert, crop, resize, rotate, reposition, caption and delete.
- Drawing: pen, pencil, highlighter, eraser, thickness, colors, freehand, shapes, arrows and lines.
- Canvas: text boxes, stickers, object selection, drag, resize, rotate, duplicate, layer ordering, lock/unlock and undo/redo.
- Pages: add/delete/reorder, change paper, autosave, search, tags, pin, print, PDF and image export.

Support mouse, keyboard, touch and stylus where supported. Mobile contextual toolbar and zoom/pan without accidental drawing. Preserve editable document and canvas data separately from rendered exports.

## 11. Existing planner modules

| Screen | Required functionality |
|---|---|
| Dashboard | Greeting, today tasks, calendar, habits, goals, focus, quick capture and upcoming reminders |
| Tasks | CRUD, priorities, categories, deadlines, recurrence, filters and drag/drop scheduling |
| Goals | Annual goals, milestones, weekly targets, progress |
| Habits | Custom frequency, completion logs, streaks, skip days and history |
| Journal | Rich text, mood, gratitude, photos, tags and searchable history |
| Focus | Pomodoro, custom durations, pause/resume, session history and optional ambient sound |
| Expenses | Income, expenses, categories, budgets, savings goals, charts and CSV export |
| Memories | Photo collections, dates, captions, thumbnails and scrapbook layouts |
| Stickers | Animals, flowers, food, work, study, travel, emotions, celebrations and seasonal packs; custom uploads, favorites and movable editable objects |
| AI assistant | Schedule suggestions, goal breakdown, study plans, overdue tasks and consent-based summaries; preview and confirm changes |
| Appearance | Themes, typography, accents, layouts, backgrounds and widget settings |

AI keys must remain server-side. No fake AI responses; show configuration status when unavailable. Never automatically send private contacts, biodata, medical or financial data to external AI services.

## 12. Authentication and paid access

Google OAuth via Supabase Auth; never request Gmail passwords. Five days of full access per verified account from first successful registration. Track trial timestamps and entitlement server-side, prevent reset on reinstall/logout/device change, show remaining time. After expiry show upgrade screen, preserve data, allow read/export and restrict premium editing. Price INR 49; billing interval (one-time or recurring) remains unconfirmed. Do not enable live payments until confirmed. Use payment-provider abstraction, server-created orders, signature verification, idempotent webhooks and verified entitlement restoration. Support account deletion and privacy controls. Offline entitlement must have a bounded, documented validity period.

## 13. Architecture

React, TypeScript, Vite, Tailwind CSS, Zustand; Supabase Auth, PostgreSQL, Storage and server-side functions; IndexedDB/Dexie, service worker and PWA manifest. Consider FullCalendar, TipTap, dnd-kit and Recharts where useful. Select a compatible drawing/canvas library after a mobile editor prototype. Avoid unnecessary dependencies.

Data entities: profiles, contacts, contact_social_links, events, holidays, tasks, goals, goal_milestones, habits, habit_logs, journal_entries, notebooks, notes, note_pages, note_assets, expenses, budgets, memories, stickers, themes, reminders, focus_sessions, user_preferences, subscriptions, trial_entitlements, payment_transactions, sync_metadata. UUIDs, timestamps, foreign keys, indexes, ownership and migrations. RLS on user-owned tables; private storage buckets and authorized access. Store asset references rather than image binaries in relational rows.

## 14. Offline and responsive behavior

Cache app shell and required fonts. Offline read/edit for downloaded planner content, tasks, notes and habits; persistent local queue, retries, idempotency, conflict handling and visible sync state. Never silently overwrite newer edits. Isolate local data per account and handle sign-out securely. Browser background reminders and sync have platform limitations; disclose and test them.

Desktop multi-column workspace and full toolbars; tablet touch-friendly adaptive layout; mobile single-column views, compact forms, contextual editing, card-based tables and no unintended horizontal overflow. Test at 320, 360, 390, 768, 1024 and 1440px widths. Optimize photos and lazy-load heavy editors.

## 15. Quality and acceptance

Accessible keyboard navigation, focus states, screen-reader labels, reduced motion, contrast, validation, loading/empty/error states, confirmation dialogs, backup/restore and export. Test cross-account isolation, storage authorization, calendar dates, contact pagination/filter/sort, editor persistence, offline conflicts, trial boundaries, payment verification and mobile interactions. No fake buttons or mock-only functionality. Use synthetic data in screenshots and tests.

## 16. Implementation roadmap

1. Inspect repository and AGENTS.md; preserve existing work. Build design-system playground, five themes, nine fonts, responsive shell, auth foundation and migrations.
2. Cover, profile, contacts, annual/monthly/daily calendar and verified holiday data.
3. Notes Studio, paper templates, rich text, drawing and image editing.
4. Dashboard, tasks, goals, habits, journal, focus, expenses, memories and stickers.
5. AI, offline synchronization, trial and payment integration.
6. Security, accessibility, performance, end-to-end tests, deployment and documentation.

At each phase run tests, inspect responsive screens, fix regressions and report verified versus incomplete work. Deliver source code, migrations, seed data, .env.example, README, AGENTS.md, deployment guide and known limitations. Start with Phase 1; do not generate the entire app in one pass.

## 17. Reference and approval rules

The generated visual boards are inspiration, not pixel-perfect specifications. Their sample personal details, calendar dates and pricing labels are illustrative, not verified facts. The written specification takes precedence. Billing interval and official holiday/Tamil date datasets require confirmation before production. No live payment collection until approved.
