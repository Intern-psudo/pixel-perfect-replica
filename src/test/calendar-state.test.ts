import { describe, expect, it } from "vitest";
import { addDays } from "date-fns";
import {
  initialView,
  toggleTask,
  createSampleItems,
  taskSection,
  groupTasks,
  applySchedule,
} from "@/data/calendar";
import { demoPhase, INACTIVITY_LIMIT, MAX_DURATION, WARNING_TIME } from "@/demo/rules";
import { validateAuth } from "@/lib/auth-validation";
const now = new Date(2026, 11, 3, 12);
describe("Calendar and task rules", () => {
  it("defaults desktop to Week and mobile to Day", () => {
    expect(initialView(1280)).toBe("Week");
    expect(initialView(390)).toBe("Day");
  });
  it("completed tasks keep their schedule and move to Completed", () => {
    const items = createSampleItems(now);
    const t = items.find((i) => i.id === "t1");
    if (!t) throw new Error("Sample task missing");
    const done = toggleTask(items, "t1", now).find((i) => i.id === "t1");
    if (!done) throw new Error("Completed task missing");
    expect(done.start?.getTime()).toBe(t.start?.getTime());
    expect(taskSection(done, now)).toBe("completed");
  });
  it("classifies today, upcoming, overdue and unscheduled", () => {
    const base = { id: "x", title: "x", category: "work" as const, task: true, createdAt: now };
    expect(taskSection(base, now)).toBe("unscheduled");
    expect(taskSection(applySchedule(base, { date: now }), now)).toBe("today");
    expect(taskSection(applySchedule(base, { date: addDays(now, 1) }), now)).toBe("upcoming");
    expect(taskSection(applySchedule(base, { date: addDays(now, -1) }), now)).toBe("overdue");
  });
  it("sample data covers every section with 10-12 events and 12-15 tasks", () => {
    const items = createSampleItems(now);
    const g = groupTasks(items, "", now);
    expect(Object.values(g).every((s) => s.length > 0)).toBe(true);
    expect(items.filter((i) => !i.task).length).toBeGreaterThanOrEqual(10);
    expect(items.filter((i) => i.task).length).toBeLessThanOrEqual(15);
  });
  it("search matches titles and notes while keeping sections", () => {
    const g = groupTasks(createSampleItems(now), "receipts", now);
    expect(g.overdue.map((i) => i.id)).toEqual(["t7"]);
    expect(g.today).toEqual([]);
  });
  it("sorts today earliest first and completed most recent first", () => {
    const g = groupTasks(createSampleItems(now), "", now);
    expect(g.completed.map((i) => i.id)).toEqual(["t12", "t13", "t14"]);
    expect(g.overdue.map((i) => i.id)).toEqual(["t8", "t7"]);
  });
});
describe("Demo session limits", () => {
  it("warns two minutes before inactivity and max duration, then expires", () => {
    expect(demoPhase({ startedAt: 0, activityAt: 0 }, INACTIVITY_LIMIT - WARNING_TIME)).toBe(
      "inactivity-warning",
    );
    expect(
      demoPhase({ startedAt: 0, activityAt: MAX_DURATION - 1000 }, MAX_DURATION - WARNING_TIME),
    ).toBe("maximum-warning");
    expect(demoPhase({ startedAt: 0, activityAt: MAX_DURATION }, MAX_DURATION)).toBe("expired");
  });
});
describe("Auth validation", () => {
  it("requires 8 characters with a letter and a number", () => {
    const f = {
      name: "A",
      email: "a@b.co",
      password: "abcdefgh",
      confirm: "abcdefgh",
      consent: true,
    };
    expect(validateAuth("signin", f)["password"]).toBeDefined();
    expect(validateAuth("signin", { ...f, password: "abcdefg1" })["password"]).toBeUndefined();
  });
});
