# Changelog

## Unreleased

### Added

- **Template ideas for the day.** Days with an occasion get a matching post template: holidays (Thanksgiving, Labor Day, Christmas, Halloween), New Year's Day, the last day of the year, a new season, halfway through the year, the start and end of a month, a campaign's launch and last day, a newsletter's send day, and your first day back after three or more days off. Upcoming empty days in the next two weeks get a quiet ✦; busy days stay clean. The day drawer lists the ideas, turns each template's blanks into fields with a live preview, and sends the result to Compose for that day. Prompt-style templates are pinned above an empty draft instead. "Not for me" hides an occasion; the calendar's ⋯ menu brings hidden ones back.
- **Offline Buffer template pack** (`js/features/template-pack.js`): 21 of Buffer's public post templates, stored offline with Buffer's permission and credited "Template by Buffer" wherever they appear. Bumped the offline cache to `postiq-v41-editorial-default`.

### Changed

- **Campaign and newsletter bands run across the top of the days.** Each range is now one full-width strip right under the day header, edge to edge in every cell it covers, instead of inset pills on the first and last day. The first and last day stay solid and labelled (name and stage count, then Sends or Ends), the days between are a slightly stronger tint, and the week view gets a taller band that sits on the header line.

## Phase 3: power layer and launch polish

### Added

- **Command menu.** Press ⌘K / Ctrl K to search calendar actions, views, navigation, Shelf, posting schedule, exports, channel filters, help, and more. Arrow keys move through results; recent commands rise when the search is empty.
- **Quick add from search.** Type a plan such as “Fri: film B-roll” in the command menu and press Enter to save it through the existing date-aware quick-add flow.
- **Calendar shortcuts.** T goes to today; arrows change periods or move day focus; M/W switch Month and Week; N opens quick add; ? opens the shortcut sheet. Shortcuts pause in fields and open dialogs.
- **One-time hint.** The first use of + Add offers a small keyboard tip and records its dismissal in local storage.
- **Keyboard help** in the calendar menu, plus an article that documents the command menu and shortcuts.

### Changed

- Refreshed the landing story around the two-layer calendar, open slots, Today, quick add, drag and undo, holidays, Shelf, and backups. Replaced the former hand-drawn mockup with a sample-data capture of the current app.
- Updated the tour to describe the current calendar, posting schedule, and Compose experience.
- Replaced browser checks that asserted the retired Queue Health page with checks for the current calendar-first product and keyboard layer.
- Added the power-layer stylesheet and script to the offline shell; bumped the cache to `postiq-v23-editorial-default`.

## Phase 2: delight

### Added

- **Today card** above the calendar (when you're viewing the current month or
  week): what's going out today, today's to-dos with checkboxes, and the next
  open slot in the coming week.
- **One-tap fill.** Open slots (in the Today card or by clicking a dashed slot)
  suggest a starred evergreen post, same channel or platform first, and say the
  exact day and time ("Reshare Thu at 11:15 AM") before queuing it in Buffer at
  that channel's usual time. "Another" cycles suggestions; "Write new" opens
  Compose on that day and channel. With nothing starred, it points to the Shelf.
- **Quick add.** "+ Add" (or N) opens a single input that reads plain English:
  "Fri: …", "next Fri", "tomorrow", "Nov 12", "11/20", "in 3 days",
  "todo …", and holiday names ("Thanksgiving: …"), with a live preview.
  "More options" still opens the full day panel.
- **Drag to reschedule** with Undo. Posts move in Buffer via `editPost`
  (id, `customScheduled`, `dueAt` only, so text and media are untouched) and
  keep their time of day; plans move locally. A rejected move snaps back.
- **Holidays** under the date (Nager.Date via a cached Netlify function), with
  a country picker and Off in the ⋯ menu.
- **Backup, restore and .ics export** in the ⋯ menu. Backups exclude Buffer
  tokens and Discord webhook URLs.

### Changed

- Empty week-view days no longer say "No loaded posts".

## Phase 1: calm calendar

### Changed

- **One row of controls.** The calendar header is now just `‹ Month ›`,
  Month/Week and **+ Add**. Filters, List view, Posting schedule, Share, tour,
  Help and Open Buffer moved into a single **⋯ menu**. **Today** only appears
  when you've paged away from today; the alerts bell only appears when
  something needs you; the status line only speaks when something is wrong.
- **Two layers in a day.** Buffer posts are solid cards with the platform icon
  (the ◷ glyph is gone). Your own plans are outlined in their colour, and to-dos
  get a small check circle. No more symbol legend. A day shows three items,
  then one "+N more".
- **Gaps are open slots.** A dashed "Open slot" / "2 open slots" replaces the
  ▲ gap warning.
- **Filters stay honest.** When a filter is on, a dot shows on ⋯ and a
  "Filtered · Clear" chip appears in the toolbar.
- **Shelf.** Content Bank and Library are now one place, the **Shelf**, with
  **Past posts** and **Ideas** tabs, and one entry in the sidebar and phone tab
  bar. Help articles use the same name.
- Turning on **Ideas on the Shelf** in Settings now says where it went
  ("Ideas now appear as a tab on your Shelf") and briefly highlights the
  Shelf in the sidebar. The Shelf stays visible whenever either half (past
  posts or ideas) is available, instead of depending on the Library switch.
- **Phones.** The toolbar sticks to the top, the week label is short
  ("Nov 1–7"), the ⋯ menu opens as a sheet, empty days are a quiet
  "Nothing planned" line, and Shelf is in the tab bar.
- Week view drops its duplicate prev/next header.
- Tour copy points at the ⋯ menu and describes the two layers.

## Phase 0 cleanup

### Fixed

- **Offline app shell.** The service worker precached 11 files that no longer
  exist, so `cache.addAll()` failed and the offline shell never installed. The
  list now mirrors `app.html`, and `scripts/check-project.js` keeps it in sync.

### Security

- **Unsplash search** now goes through `/.netlify/functions/unsplash-search`
  instead of calling Unsplash from the browser with a hardcoded key. Needs the
  `UNSPLASH_ACCESS_KEY` environment variable in Netlify.

### Removed

- The hidden Home dashboard (view, navigation, helpers and styles). The app
  opens on the calendar; old links to Home land there too.
- The unused "mobile coming soon" screen.
- The unused `assets/` prototype, the deployed `archive/` folder, and the
  `buffer-pulse` and `approval` functions. Retired code is kept on the
  `archive/retired-features` branch.

## Calendar-first simplification

A pass to make PostIQ easier for newer creators: the calendar is the planning
spine and Compose is the writing tool; everything else supports that loop.

### Added

- **Content runway** on the calendar: per channel, "Covered for N days — new
  content needed by DATE", counting non-posting days. Calm when healthy, no
  alarm colors.
- **Posting schedule** modal (opened from the calendar): days + target per
  channel, plan time off, and **evergreen reshares** that queue starred Library
  posts into Buffer to keep a streak alive during a break.
- Connection/health strip on the calendar (connect / reconnect, token expiring,
  stale data) with a "you're well ahead — a break is fine" nudge.

### Changed

- **Queue Health** is no longer a separate page — its runway and connection
  signals now live on the calendar; the runway number shows in one unit.
- **Library** drops performance metrics and becomes a reuse/evergreen tool
  (star, Reshare, Rewrite); it no longer runs the heavy metrics probe.
- **Trending** moved from Content Bank into a Compose writing-tools tab and is
  loaded only when opened (no fetch on every app start).
- New accounts start with Calendar + Compose; Content Bank is opt-in. Tour
  trimmed to three steps (calendar, schedule, Compose).

### Removed

- **Pulse**, **Content Pillars**, and **Approvals** retired from the app
  (moved to `archive/`). Approvals' reviewer flow is retired with it.

## Calendar-first landing and tour

### Added

- Five-step product tour (calendar, planning context, Queue Health, Your Pace, Content Bank) as the single onboarding: opens once on a first visit, skippable, and restartable
- “Take a tour” entry points in the sidebar, Calendar header and mobile More menu
- Two-column hero with an animated, illustrated calendar; illustrated Queue Health and Content Bank mockups labelled as sample data
- Share image built from a real-app screenshot with sample data

### Changed

- Landing page leads with the calendar: “Your Buffer calendar, with room to think.”
- Primary CTA “Sign in with Buffer” returns to the calendar; secondary “Preview the calendar” opens it without sign-in
- Help Center, README, manifest and social metadata describe the current product

### Removed

- Thread splitter demo and messaging (no longer in the app); “first companion app” claim
- Getting-started banner and per-view tips (replaced by the tour)

## Focused Writing Space

### Added

- Distraction-free Focus Mode for Compose
- Local draft autosave and safe restoration after refresh
- Collapsible writing-tools rail on desktop
- Writing-tools bottom sheet and sticky Buffer actions on mobile
- Searchable Notebook, Hooks, Hashtags, Templates, Pillars, and AI Assist tabs
- One-click Notebook pinning or note insertion inside Compose
- Saved hooks plus openings from starred and top-performing Library posts
- Reusable hashtag sets that append directly to the active draft

### Improved

- Larger, calmer editor dimensions across screen sizes
- Mobile toolbar scrolling and keyboard-safe use of dynamic viewport units
- Accessible writing-tool state, focus return, and Escape-key behavior
- Live resource counts and automatic updates when Notebook, Template, or Library data changes

## Public Beta Launch Prep

### Added

- Buffer sign-in flow
- Calendar planning view
- Composer workspace
- Thread splitting
- Ideas / Content Pillars workflow
- Snapshot sharing
- Feature flags through Netlify config
- Global error/status banner

### Improved

- Snapshot shared views
- OAuth routing from landing page
- SEO and social sharing metadata
- Privacy/trust copy
- Settings layout and About section
- App stability and error handling

### Known Beta Notes

- Some features may change as Buffer’s API evolves.
- Snapshot links are static copies and anyone with the link can view included content.
- Media previews depend on available post data.
- Optional tools may be paused with feature flags during beta.
