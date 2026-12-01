import { describe, expect, it } from "vitest";
import { initialView, toggleTask, createMockItems } from "@/data/calendar";
describe("Calendar workspace rules", () => {
  it("defaults desktop to Week", () => {
    expect(initialView(1280)).toBe("Week");
  });
  it("defaults mobile to Day", () => {
    expect(initialView(390)).toBe("Day");
  });
  it("keeps completed tasks in their original calendar position", () => {
    const items = createMockItems(new Date(2026, 10, 30));
    const task = items.find((i) => i.id === "4");
    expect(task?.task).toBe(true);
    const next = toggleTask(items, "4");
    const completed = next.find((i) => i.id === "4");
    expect(completed?.completed).toBe(true);
    expect(completed?.start?.getTime()).toBe(new Date(2026, 10, 30, 14, 0).getTime());
    expect(completed?.end?.getTime()).toBe(new Date(2026, 10, 30, 15, 0).getTime());
    expect(next.length).toBe(items.length);
  });
  it("includes tasks without dates and does not automatically schedule them", () => {
    const tasks = createMockItems(new Date(2026, 10, 30)).filter((i) => i.task && !i.start);
    expect(tasks.map((i) => i.id)).toEqual(["u1", "u2", "u3"]);
    expect(tasks.every((i) => i.end === undefined)).toBe(true);
  });
});
