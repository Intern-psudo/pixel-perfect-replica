# Calios implementation

- [x] Audit repository and uploaded requirements; retain TanStack Start, FullCalendar, tokens, Inbox and Settings.
- [ ] Shared in-memory data service, relative samples and task rules.
- [ ] Tasks overview, sections, search, quick add, details, edit, schedule, delete/undo.
- [ ] Sign In, Sign Up, Forgot Password, legal placeholders and access screens.
- [ ] Demo entry, profile menu, restart/exit, timers, cross-tab protocol and fallback lock.
- [ ] Calendar integration, responsive verification and targeted tests.

Implementation plan: keep existing CalendarEngine and shell state API, back its items with a replaceable demo data service, add task UI and independent authentication layouts, then verify real demo flows and cross-tab lifecycle. No backend or real authentication is connected.
