import {
  addDays,
  addMinutes,
  format,
  isBefore,
  isSameDay,
  setHours,
  setMinutes,
  startOfDay,
} from "date-fns";

export type CalendarView = "Day" | "Week" | "Month" | "Agenda";
export type Category = "work" | "personal" | "other" | "deadline";

/** One record type backs both calendar events and tasks, so Calendar and Tasks never diverge. */
export type CalendarItem = {
  id: string;
  title: string;
  /** Scheduled date. For tasks this is the single "schedule for" value. */
  start?: Date;
  end?: Date;
  /** Date-only tasks: scheduled for a day without a time. */
  allDay?: boolean;
  category: Category;
  task?: boolean;
  completed?: boolean;
  completedAt?: Date;
  createdAt: Date;
  location?: string;
  notes?: string;
};

export type TaskSection = "today" | "upcoming" | "overdue" | "unscheduled" | "completed";
export const taskSections: { id: TaskSection; label: string; empty: string }[] = [
  { id: "today", label: "Today", empty: "No tasks scheduled for today." },
  { id: "upcoming", label: "Upcoming", empty: "Nothing planned ahead yet." },
  { id: "overdue", label: "Overdue", empty: "You're all caught up!" },
  { id: "unscheduled", label: "Unscheduled", empty: "No tasks waiting to be scheduled." },
  { id: "completed", label: "Completed", empty: "Completed tasks will appear here." },
];

export const categories: { id: Category; label: string }[] = [
  { id: "work", label: "Work" },
  { id: "personal", label: "Personal" },
  { id: "other", label: "Other" },
  { id: "deadline", label: "Deadlines" },
];
export const viewIds: Record<CalendarView, string> = {
  Day: "timeGridDay",
  Week: "timeGridWeek",
  Month: "dayGridMonth",
  Agenda: "listWeek",
};
export function initialView(width: number): CalendarView {
  return width < 700 ? "Day" : "Week";
}
export function toggleTask(items: CalendarItem[], id: string, now = new Date()): CalendarItem[] {
  return items.map((item) =>
    item.id === id && item.task ? setTaskCompleted(item, !item.completed, now) : item,
  );
}
export function setTaskCompleted(
  item: CalendarItem,
  completed: boolean,
  now = new Date(),
): CalendarItem {
  const { completedAt: _drop, ...rest } = item;
  return completed ? { ...rest, completed: true, completedAt: now } : { ...rest, completed: false };
}
export type TaskSchedule = { date: Date; time?: string };
/** Applies the single schedule concept: a date with an optional "HH:mm" time; null unschedules. */
export function applySchedule(item: CalendarItem, schedule: TaskSchedule | null): CalendarItem {
  const { start: _s, end: _e, allDay: _a, ...rest } = item;
  if (!schedule) return rest;
  const day = startOfDay(schedule.date);
  if (!schedule.time) return { ...rest, start: day, allDay: true };
  const [h, m] = schedule.time.split(":").map(Number);
  const start = setMinutes(setHours(day, h ?? 0), m ?? 0);
  const length =
    item.start && item.end && !item.allDay ? item.end.getTime() - item.start.getTime() : 30 * 60000;
  return { ...rest, start, end: new Date(start.getTime() + Math.max(length, 15 * 60000)) };
}
export function scheduleTime(item: CalendarItem): string | undefined {
  return item.start && !item.allDay ? format(item.start, "HH:mm") : undefined;
}
export function taskSection(item: CalendarItem, now = new Date()): TaskSection {
  if (item.completed) return "completed";
  if (!item.start) return "unscheduled";
  if (isSameDay(item.start, now)) return "today";
  return isBefore(item.start, startOfDay(now)) ? "overdue" : "upcoming";
}
const time = (d?: Date) => d?.getTime() ?? 0;
export function sortTasks(section: TaskSection, tasks: CalendarItem[]): CalendarItem[] {
  const list = [...tasks];
  if (section === "unscheduled") return list.sort((a, b) => time(b.createdAt) - time(a.createdAt));
  if (section === "completed")
    return list.sort((a, b) => time(b.completedAt) - time(a.completedAt));
  // Today, Upcoming, Overdue: earliest/nearest/oldest first are all ascending by schedule.
  return list.sort((a, b) => time(a.start) - time(b.start));
}
export function matchesSearch(item: CalendarItem, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return item.title.toLowerCase().includes(q) || (item.notes ?? "").toLowerCase().includes(q);
}
export function groupTasks(items: CalendarItem[], query: string, now = new Date()) {
  const groups: Record<TaskSection, CalendarItem[]> = {
    today: [],
    upcoming: [],
    overdue: [],
    unscheduled: [],
    completed: [],
  };
  for (const item of items)
    if (item.task && matchesSearch(item, query)) groups[taskSection(item, now)].push(item);
  for (const s of taskSections) groups[s.id] = sortTasks(s.id, groups[s.id]);
  return groups;
}
export function scheduleLabel(item: CalendarItem, now = new Date()) {
  if (!item.start) return "Not scheduled";
  const day = isSameDay(item.start, now)
    ? "Today"
    : isSameDay(item.start, addDays(now, 1))
      ? "Tomorrow"
      : isSameDay(item.start, addDays(now, -1))
        ? "Yesterday"
        : format(
            item.start,
            item.start.getFullYear() === now.getFullYear() ? "EEE, MMM d" : "MMM d, yyyy",
          );
  return item.allDay ? day : `${day} · ${format(item.start, "h:mm a")}`;
}
export function timeRange(item: CalendarItem) {
  if (!item.start) return "No date scheduled";
  if (item.allDay) return "Any time";
  return `${format(item.start, "h:mm")} – ${item.end ? format(item.end, "h:mm a") : format(item.start, "a")}`;
}
export function todayItems(items: CalendarItem[], today: Date) {
  return items
    .filter((i) => i.start && isSameDay(i.start, today))
    .sort((a, b) => (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0));
}

/** Demo sample data, relative to `now`: two weeks back to two weeks ahead. */
export function createSampleItems(now = new Date()): CalendarItem[] {
  const today = startOfDay(now);
  const at = (offset: number, t: string) => {
    const [h, m] = t.split(":").map(Number);
    return setMinutes(setHours(addDays(today, offset), h ?? 0), m ?? 0);
  };
  const created = (offset: number) => addDays(today, offset - 1);
  const event = (
    id: string,
    title: string,
    offset: number,
    start: string,
    end: string,
    category: Category,
    extra: Partial<CalendarItem> = {},
  ): CalendarItem => ({
    id,
    title,
    start: at(offset, start),
    end: at(offset, end),
    category,
    createdAt: created(Math.min(offset, 0) - 3),
    ...extra,
  });
  const task = (
    id: string,
    title: string,
    category: Category,
    when: { offset: number; time?: string } | null,
    extra: Partial<CalendarItem> = {},
  ): CalendarItem => {
    const base: CalendarItem = {
      id,
      title,
      category,
      task: true,
      completed: false,
      createdAt: created(-4),
      ...extra,
    };
    if (!when) return base;
    if (!when.time) return { ...base, start: addDays(today, when.offset), allDay: true };
    const start = at(when.offset, when.time);
    return { ...base, start, end: addMinutes(start, 30) };
  };
  return [
    event("e1", "Weekly team planning", 0, "09:00", "10:00", "work", {
      location: "Google Meet",
      notes: "Align on priorities for the week and confirm owners for the launch checklist.",
    }),
    event("e2", "Lunch with Emma", 0, "12:30", "13:30", "personal", {
      location: "The Green Table",
    }),
    event("e3", "Product design review", 1, "14:00", "15:30", "work", {
      location: "Meeting room 2",
      notes: "Walk through the new onboarding flow with design and engineering.",
    }),
    event("e4", "Yoga class", 2, "07:30", "08:30", "personal", { location: "Riverside Studio" }),
    event("e5", "Client workshop: Q3 roadmap", 3, "10:00", "12:00", "other", { location: "Zoom" }),
    event("e6", "Dentist appointment", 5, "15:00", "16:00", "personal", {
      location: "Oak Street Dental",
    }),
    event("e7", "Project handoff", 8, "11:00", "12:00", "deadline", {
      notes: "Final assets and documentation due to the development team.",
    }),
    event("e8", "Quarterly business review", 10, "13:00", "14:30", "work", {
      location: "Google Meet",
    }),
    event("e9", "Weekend hike", 12, "09:00", "12:00", "personal", {
      location: "Cedar Ridge trail",
    }),
    event("e10", "UX writing course", -3, "18:00", "19:30", "other", { location: "Online" }),
    event("e11", "1:1 with Priya", -6, "11:00", "11:30", "work", { location: "Google Meet" }),
    event("e12", "Coffee with Alex", -11, "08:30", "09:15", "personal", {
      location: "Neighbourhood Coffee",
    }),
    task(
      "t1",
      "Review sprint backlog",
      "work",
      { offset: 0, time: "11:00" },
      {
        notes: "Flag anything blocked before Thursday's stand-up.",
      },
    ),
    task("t2", "Pick up dry cleaning", "personal", { offset: 0 }),
    task(
      "t3",
      "Reply to Jordan's proposal",
      "work",
      { offset: 0, time: "16:00" },
      {
        notes: "Share thoughts on budget and timeline.",
      },
    ),
    task("t4", "Book flights for the design conference", "work", { offset: 4, time: "10:00" }),
    task("t5", "Renew gym membership", "personal", { offset: 7 }),
    task(
      "t6",
      "Prepare QBR slides",
      "work",
      { offset: 9 },
      {
        notes: "Pull revenue and retention numbers from the dashboard.",
      },
    ),
    task(
      "t7",
      "Submit expense report",
      "work",
      { offset: -2 },
      { notes: "Include receipts from the client dinner." },
    ),
    task("t8", "Update portfolio case study", "other", { offset: -5, time: "15:00" }),
    task("t9", "Read “Deep Work”, chapter 4", "other", null, { createdAt: created(-1) }),
    task("t10", "Organize research bookmarks", "work", null, { createdAt: created(-3) }),
    task("t11", "Plan weekend meal prep", "personal", null, { createdAt: created(-6) }),
    task(
      "t12",
      "Send meeting notes",
      "work",
      { offset: -1, time: "10:00" },
      {
        completed: true,
        completedAt: at(-1, "10:20"),
      },
    ),
    task(
      "t13",
      "Schedule car service",
      "personal",
      { offset: -4 },
      { completed: true, completedAt: at(-4, "17:00") },
    ),
    task(
      "t14",
      "Finish TypeScript module",
      "other",
      { offset: -8, time: "19:00" },
      {
        completed: true,
        completedAt: at(-8, "20:10"),
      },
    ),
  ];
}
