import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoService } from "@/demo/service";
import { INACTIVITY_LIMIT, MAX_DURATION, WARNING_TIME } from "@/demo/rules";
class TestChannel {
  static instances = new Set<TestChannel>();
  onmessage: ((event: { data: unknown }) => void) | null = null;
  constructor(public name: string) {
    TestChannel.instances.add(this);
  }
  postMessage(data: unknown) {
    for (const channel of TestChannel.instances)
      if (channel !== this && channel.name === this.name)
        setTimeout(() => channel.onmessage?.({ data: structuredClone(data) }), 0);
  }
  close() {
    TestChannel.instances.delete(this);
  }
}
const services: DemoService[] = [];
function adapter() {
  const ended = vi.fn(),
    reset = vi.fn();
  const service = new DemoService(ended, reset);
  services.push(service);
  service.initialize();
  return { service, ended, reset };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 3, 12));
  vi.stubGlobal("BroadcastChannel", TestChannel);
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  services.splice(0).forEach((s) => s.dispose());
  TestChannel.instances.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("Shared demo session", () => {
  it("requires explicit start and joins an already-open in-memory session", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    expect(a.service.getSnapshot().active).toBe(false);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    expect(b.service.getSnapshot().active).toBe(true);
    expect(b.service.getSnapshot().items.length).toBe(26);
  });
  it("synchronizes create, completion, scheduling, deletion and undo records", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    const task = {
      id: "test-task",
      title: "Cross-tab task",
      task: true,
      category: "work" as const,
      createdAt: new Date(),
    };
    a.service.create(task);
    await vi.advanceTimersByTimeAsync(1);
    expect(b.service.getSnapshot().items.find((t) => t.id === task.id)?.title).toBe(task.title);
    b.service.update({
      ...task,
      completed: true,
      completedAt: new Date(),
      start: new Date(2026, 11, 4, 10),
    });
    await vi.advanceTimersByTimeAsync(1);
    expect(
      a.service
        .getSnapshot()
        .items.find((t) => t.id === task.id)
        ?.start?.getHours(),
    ).toBe(10);
    a.service.delete(task.id);
    await vi.advanceTimersByTimeAsync(1);
    expect(b.service.getSnapshot().items.some((t) => t.id === task.id)).toBe(false);
    a.service.create(task);
    await vi.advanceTimersByTimeAsync(1);
    expect(b.service.getSnapshot().items.some((t) => t.id === task.id)).toBe(true);
  });
  it("keeps simultaneous changes to different records", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.create({ id: "a", title: "A", category: "work", createdAt: new Date() });
    b.service.create({ id: "b", title: "B", category: "work", createdAt: new Date() });
    await vi.advanceTimersByTimeAsync(1);
    expect(a.service.getSnapshot().items.some((t) => t.id === "b")).toBe(true);
    expect(b.service.getSnapshot().items.some((t) => t.id === "a")).toBe(true);
  });
  it("restart clears temporary records and resets all open tabs", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.delete("t1");
    a.service.restart();
    await vi.advanceTimersByTimeAsync(1);
    expect(b.service.getSnapshot().items.some((t) => t.id === "t1")).toBe(true);
    expect(b.reset).toHaveBeenCalledWith("restart");
  });
  it("inactivity warns at 28 minutes, Continue preserves changes and expiration ends both tabs", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.delete("t1");
    await vi.advanceTimersByTimeAsync(INACTIVITY_LIMIT - WARNING_TIME + 1000);
    expect(a.service.getSnapshot().phase).toBe("inactivity-warning");
    a.service.activity(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(b.service.getSnapshot().phase).toBe("active");
    expect(b.service.getSnapshot().items.some((t) => t.id === "t1")).toBe(false);
    await vi.advanceTimersByTimeAsync(INACTIVITY_LIMIT + 1000);
    expect(a.ended).toHaveBeenCalledWith(true);
    expect(b.service.getSnapshot().active).toBe(false);
  });
  it("maximum duration cannot be extended by activity", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    for (let i = 0; i < 7; i++) {
      await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
      a.service.activity(true);
    }
    await vi.advanceTimersByTimeAsync(13 * 60 * 1000 + 1000);
    expect(a.service.getSnapshot().phase).toBe("maximum-warning");
    a.service.activity(true);
    expect(a.service.getSnapshot().phase).toBe("maximum-warning");
    await vi.advanceTimersByTimeAsync(WARNING_TIME + 1000);
    expect(a.service.getSnapshot().active).toBe(false);
  });
  it("continues after the original tab closes, but does not restore after the last tab closes", async () => {
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.start();
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    a.service.dispose();
    expect(b.service.getSnapshot().active).toBe(true);
    b.service.dispose();
    const c = adapter();
    await vi.advanceTimersByTimeAsync(260);
    expect(c.service.getSnapshot().active).toBe(false);
  });
  it("fallback restricts the second tab and releases the ownership lock on exit", async () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const a = adapter();
    await vi.advanceTimersByTimeAsync(260);
    expect(a.service.start()).toBe(true);
    const b = adapter();
    await vi.advanceTimersByTimeAsync(260);
    expect(b.service.start()).toBe(false);
    expect(b.service.getSnapshot().blocked).toBe(true);
    expect(localStorage.getItem("calios-demo-owner")).not.toContain("Review sprint");
    a.service.exit();
    expect(b.service.start()).toBe(true);
  });
});
