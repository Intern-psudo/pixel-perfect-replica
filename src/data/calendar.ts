import { addDays, startOfWeek, setHours, setMinutes, format, isSameDay } from "date-fns";

export type CalendarView = "Day" | "Week" | "Month" | "Agenda";
export type Category = "work" | "personal" | "other" | "deadline";
export type CalendarItem = {
  id: string;
  title: string;
  start?: Date;
  end?: Date;
  category: Category;
  task?: boolean;
  completed?: boolean;
  location?: string;
  notes?: string;
};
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
export function toggleTask(items: CalendarItem[], id: string): CalendarItem[] {
  return items.map((item) =>
    item.id === id && item.task ? { ...item, completed: !item.completed } : item,
  );
}
export function timeRange(item: CalendarItem) {
  if (!item.start) return "No date scheduled";
  return `${format(item.start, "h:mm")} – ${item.end ? format(item.end, "h:mm a") : format(item.start, "a")}`;
}
export function todayItems(items: CalendarItem[], today: Date) {
  return items
    .filter((i) => i.start && isSameDay(i.start, today))
    .sort((a, b) => (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0));
}
export function createMockItems(now = new Date()): CalendarItem[] {
  const week = startOfWeek(now, { weekStartsOn: 1 });
  const at = (day: number, time: string) => {
    const [h, m] = time.split(":").map(Number);
    return setMinutes(setHours(addDays(week, day), h ?? 0), m ?? 0);
  };
  const event = (
    id: string,
    title: string,
    day: number,
    start: string,
    end: string,
    category: Category,
    extra: Partial<CalendarItem> = {},
  ): CalendarItem => ({ id, title, start: at(day, start), end: at(day, end), category, ...extra });
  return [
    event("1", "Weekly planning", 0, "09:00", "10:00", "work", {
      location: "Google Meet",
      notes:
        "Align on priorities for the week. Bring updates on the website refresh and the Q4 roadmap.",
    }),
    event("2", "Design deep work", 0, "10:30", "12:00", "work", {
      location: "Focus time",
      notes: "Explore the next iteration of the onboarding experience. Notifications off.",
    }),
    event("3", "Lunch with Emma", 0, "12:30", "13:30", "personal", { location: "The Green Table" }),
    event("4", "Review project brief", 0, "14:00", "15:00", "work", {
      task: true,
      notes: "Review the client feedback and add comments to the shared brief.",
    }),
    event("5", "Product sync", 0, "15:30", "16:30", "work", { location: "Google Meet" }),
    event("6", "Morning run", 1, "08:00", "09:00", "personal", { location: "Riverside Park" }),
    event("7", "Team stand-up", 1, "09:30", "10:00", "work", { location: "Google Meet" }),
    event("8", "Website exploration", 1, "10:30", "12:30", "work", { location: "Focus time" }),
    event("9", "Send proposal", 1, "14:00", "15:00", "work", { task: true, completed: true }),
    event("10", "Client catch-up", 1, "15:30", "16:30", "other", { location: "Zoom" }),
    event("11", "Brand workshop", 2, "09:00", "11:00", "work", { location: "Meeting room 2" }),
    event("12", "Coffee with Alex", 2, "11:30", "12:15", "personal", {
      location: "Neighbourhood Coffee",
    }),
    event("13", "Q4 roadmap review", 2, "14:00", "15:30", "work", { location: "Google Meet" }),
    event("14", "Stakeholder check-in", 2, "14:30", "15:00", "other", {
      location: "Zoom",
      notes: "A short check-in with the project sponsor.",
    }),
    event("15", "Read research notes", 2, "16:00", "17:00", "work", { task: true }),
    event("16", "Team stand-up", 3, "09:30", "10:00", "work"),
    event("17", "Build & iterate", 3, "10:30", "12:30", "work", { location: "Focus time" }),
    event("18", "Dentist appointment", 3, "14:00", "15:00", "personal", {
      location: "Oak Street Dental",
    }),
    event("19", "Prepare presentation", 3, "16:00", "17:00", "work", { task: true }),
    event("20", "Design review", 4, "09:00", "10:30", "work", { location: "Google Meet" }),
    event("21", "Project handoff", 4, "11:00", "12:00", "deadline", {
      notes: "Final assets and documentation due to the development team.",
    }),
    event("22", "Weekly reflection", 4, "14:00", "15:00", "work", { task: true }),
    event("23", "Dinner with friends", 4, "18:00", "19:30", "personal", {
      location: "Little Olive",
    }),
    event("24", "Farmers market", 5, "10:00", "11:30", "personal", { location: "Town Square" }),
    event("25", "Sunday reset", 6, "16:00", "17:00", "personal"),
    { id: "u1", title: "Book annual health check", category: "personal", task: true },
    { id: "u2", title: "Outline next blog post", category: "work", task: true },
    { id: "u3", title: "Organize research bookmarks", category: "other", task: true },
    event("26", "December kickoff", 7, "10:00", "11:00", "work", { location: "Google Meet" }),
  ];
}
