# Calios implementation

- [x] Audit repository and uploaded requirements; retain TanStack Start, FullCalendar, tokens, Inbox and Settings.
- [x] Shared in-memory data service, relative samples and task rules.
- [x] Tasks overview, sections, search, quick add, details, edit, schedule, delete/undo.
- [x] Sign In, Sign Up, Forgot Password, legal placeholders and access screens.
- [x] Demo entry, profile menu, restart/exit, timers, cross-tab protocol and fallback lock.
- [x] Calendar integration, responsive verification and targeted tests.

Implementation plan: keep existing CalendarEngine and shell state API, back its items with a replaceable demo data service, add task UI and independent authentication layouts, then verify real demo flows and cross-tab lifecycle. No backend or real authentication is connected.


## Implementation report
- Added a full Tasks workspace, public UI-only authentication and legal placeholders, protected-workspace access screens, and temporary Demo Mode.
- Shared data: Calendar and Tasks use the same DemoService records through workspace context. Per-record stamped updates and session epochs synchronize concurrent tabs; data never enters persistent storage. Metadata-only session and ownership markers support refresh and fallback coordination.
- Demo: explicit entry, relative samples (12 events / 14 tasks), restart, exit, 30-minute inactivity and two-hour maximum limits, two-minute warnings, cross-tab changes and joining, refresh reset, single-tab fallback.
- Modified existing shell, calendar workspace/engine and event creation record metadata, home/root/tasks routes, shared calendar domain, tokens/styles, favicon and tests. Inbox and Settings route/content files were not changed.
- New modules: auth pages/validation, Tasks workspace/forms/details/actions, demo service/timer rules, route metadata helper, signin/signup/forgot-password/terms/privacy routes and service tests.
- Still UI-only: account creation/sign-in/OAuth/reset, legal policies, capture/import extraction. No accounts, emails or backend writes are simulated.
- Checks executed: `bunx vitest run --maxWorkers=2` (17 passing); `bunx eslint .` (0 errors, existing/component-export Fast Refresh warnings); an earlier `oj typecheck -b --noEmit` completed successfully, and subsequent platform type/build checks reported build OK. No manual production build was run because the platform runs it automatically.
- Browser verification: task creation/edit/scheduling/completion/reopening/delete/undo through Calendar and Tasks; two-tab updates; search; refresh reset with route/search preservation; exit; fallback restriction; desktop, phone, tablet/reduced motion, dark theme; signup validation and honest reset feedback; inactivity warning/Continue/expiration redirect and toast. Maximum duration and original/last-tab behavior additionally tested with fake timers.
- Review: one dirty-editor re-selection issue was corrected by leaving the already-open task selection unchanged; the initial empty-scope review was replaced by a successful review of the actual delta.
- Design deviation: kept the calendar/task illustration but omitted floating decorative orbs to comply with the project platform's decoration restrictions.
- Limitations: fallback locks use a two-minute stale-owner lease for crash recovery and best-effort release; no WCAG certification or exhaustive timezone/browser matrix is claimed. Loading UI exists, but the synchronous mock service has no genuine remote failure path to exercise.
