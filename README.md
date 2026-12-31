# Little Days

Little Days is a responsive personal planner for the 2027 edition. This repository contains the application shell, planner pages, Notes Studio, and Phase 4 productivity modules.

## Run locally

Requires Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

The local planner works without a Supabase project. Run `npm run build` to type-check and build the static site. Install the Playwright browser with `npx playwright install chromium`, then run `npm test`. To test a running server, set `PLANNER_TEST_URL` to its URL before running the suite.

## Phase 1 scope

- Responsive sidebar, mobile navigation, and direct links.
- Five color themes and nine font families with independent controls for headings, body copy, and handwriting.
- Browser-local appearance and a sample checklist, a navigable 2027 month grid, and an in-session focus timer.
- Configurable Google OAuth and an ownership-protected Supabase schema for future profile and preference synchronization.

See [Deployment](DEPLOYMENT.md) for configuration and [the product spec](LITTLE_DAYS_DESIGN_SPEC.md) for the roadmap.

## Phase 2 planner

- Open **Cover** to change the title, cover year, owner, and photo. The calendar edition stays fixed to 2027.
- **Profile** includes contact details, calculated age, custom fields, and a print layout. Emergency and medical details are hidden in the profile and excluded from print by default.
- **Contacts** supports the Personal, Professional, and Important categories. Search and filters apply before pagination. Import and export use Little Days version 1 JSON. Import skips duplicates and invalid records and reports the counts. A contact export contains personal data and should be stored privately.
- **Calendar** includes year, month, week, and day views, recurring entries, contact birthdays, and date links to the daily planner. The Chennai Tamil month and day labels follow the cited civil-date calendar. Government holidays follow G.O.Ms. 613, dated 6 October 2026. [Official gazette](https://www.stationeryprinting.tn.gov.in/extraordinary/2026/437_Ex_II_1_2026.pdf) · [Chennai Tamil daily calendar](https://daytamilcalendar.com/daily-calendar/2027/) · [Chennai festival calendar](https://www.drikpanchang.com/tamil/tamil-calendar.html?geoname-id=1264527&year=2027)
- **Daily planner** includes appointments, an hourly schedule, priorities, shared scheduled tasks, daily habits, water tracking, mood, notes, photos, and stickers. Use **Print / PDF** and select the browser's PDF destination.

## Known limitations

Planner records are saved in browser storage under a guest space or the signed-in account's local space. Guest data stays in the guest space after sign-in. Appearance preferences are browser-wide. Local browser storage is accessible to anyone with access to the browser profile, and clearing site data deletes local records.

Photos are resized on upload to reduce storage use. Reminders surface while the app is open and use India Standard Time. Monthly repeats on a day missing from a month skip that month. Edits and deletes of a recurring entry apply to its whole series. The focus timer resets when the app reloads. Cloud synchronization, full offline loading, background notifications, and subscription access are scheduled for later phases.

## Notes Studio

- Use **Notes** to create notebooks and pages. Search titles, tags, and page text. Pin frequently used pages and use the notebook library to reorder pages.
- Choose a paper template for each page. The **Type** toolbar supports headings, fonts, text size and color, emphasis, highlights, lists, checklists, links, and tables.
- Use **Pen**, **Highlighter**, **Eraser**, or **Shape** to draw with a mouse, touch, or stylus. The eraser removes entire unlocked strokes or objects. **Type** lets you scroll on touch screens. Use **Select** to move objects or use the layer inspector to position, resize, rotate, crop, caption, reorder, lock, or duplicate them.
- **Print / PDF** opens the browser's print dialog for the current page. **PNG** downloads the visible paper with its text and artwork. Editing data stays available in the notebook.
- Edits autosave to the current browser space. Undo and redo cover page edits in the current editing session. If another tab has saved the same page, the editor asks which local version to keep.

## Backup and recovery

Open **Account** and choose **Download backup** to save the current browser space, including notebooks and their editable artwork. To recover it, choose the JSON file, review its record counts, and confirm replacement. This backup covers planner records, including dashboard tasks. Browser-wide appearance preferences are stored separately.

Keep backups private. They include profile details, contacts, note content, and photos. Available space depends on the browser's site-storage quota. The notes editor reports save failures and keeps unsaved edits available in the active tab.

## Phase 4 modules

- **Tasks** uses the same records as Quick capture, the dashboard, and the daily planner. Add a priority, category, scheduled date, deadline, or recurrence. Use the week board to drag tasks to scheduled dates, or edit a date directly on touch devices. Calendar dates show scheduled work and deadlines. Removing a dated occurrence from the daily planner skips that occurrence of a recurring task.
- **Goals and habits** track annual goals, milestones, dated weekly targets, and habit schedules. A goal's progress counts completed steps. Habit streaks count completed occurrences. Skipped occurrences preserve the streak without increasing it.
- **Journal and focus** keep dated rich-text entries and Pomodoro session history. Journal moods appear in the daily planner. Focus keeps counting when you navigate within Little Days. The active timer resets on a page reload. Brown noise is optional.
- **Expenses** groups income and spending in INR, with category budgets, savings goals, and CSV export for the selected month and transaction filter.
- **Memories and stickers** store photo collections, scrapbook layouts, built-in sticker packs, uploaded stickers, and favorites. Place stickers in a daily page or as editable objects on a Notes Studio page.

Phase 4 records are saved in the active browser space and included in planner backups. The guest space brings forward its browser's previous Quick capture checklist. The dashboard uses the date selected in its calendar for task, habit, and spending summaries.
