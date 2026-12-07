import { z } from "zod";
import { createSampleItems, type CalendarItem } from "@/data/calendar";
import { demoPhase } from "./rules";
const date = z.coerce.date();
const itemSchema = z.object({
  id: z.string().min(1).max(200),
  title: z.string().max(10000),
  createdAt: date,
  start: date.optional(),
  end: date.optional(),
  completedAt: date.optional(),
  category: z.enum(["work", "personal", "other", "deadline"]),
  task: z.boolean().optional(),
  completed: z.boolean().optional(),
  allDay: z.boolean().optional(),
  notes: z.string().optional(),
  location: z.string().optional(),
});
const stampSchema = z.object({ at: z.number().finite(), tab: z.string() });
const recordSchema = z.object({ item: itemSchema.nullable(), stamp: stampSchema });
const sessionSchema = z.object({
  id: z.string(),
  startedAt: z.number().finite(),
  activityAt: z.number().finite(),
  epoch: stampSchema,
  records: z.record(z.string(), recordSchema),
});
const envelope = { version: z.literal(1), sender: z.string(), messageId: z.string() };
const messageSchema = z.discriminatedUnion("type", [
  z.object({ ...envelope, type: z.literal("request"), requestId: z.string() }),
  z.object({
    ...envelope,
    type: z.literal("snapshot"),
    target: z.string(),
    session: sessionSchema,
  }),
  z.object({
    ...envelope,
    type: z.literal("reset"),
    session: sessionSchema,
    reason: z.enum(["start", "restart", "refresh"]),
  }),
  z.object({
    ...envelope,
    type: z.literal("change"),
    sessionId: z.string(),
    records: z.record(z.string(), recordSchema),
  }),
  z.object({
    ...envelope,
    type: z.literal("activity"),
    sessionId: z.string(),
    at: z.number().finite(),
  }),
  z.object({ ...envelope, type: z.literal("end"), sessionId: z.string(), expired: z.boolean() }),
]);
type Session = z.infer<typeof sessionSchema>;
type Stamp = z.infer<typeof stampSchema>;
type RecordValue = { item: CalendarItem | null; stamp: Stamp };
type Payload =
  | { type: "request"; requestId: string }
  | { type: "snapshot"; target: string; session: Session }
  | { type: "reset"; session: Session; reason: "start" | "restart" | "refresh" }
  | { type: "change"; sessionId: string; records: Record<string, RecordValue> }
  | { type: "activity"; sessionId: string; at: number }
  | { type: "end"; sessionId: string; expired: boolean };
export type DemoState = {
  ready: boolean;
  active: boolean;
  blocked: boolean;
  items: CalendarItem[];
  phase: ReturnType<typeof demoPhase>;
  resetKey: number;
  error: string | null;
};
const newer = (a: Stamp, b: Stamp) => a.at > b.at || (a.at === b.at && a.tab > b.tab);
const MARKER = "calios-demo-tab",
  LOCK = "calios-demo-owner";
/** Browser-only in-memory adapter. Browser storage contains only coordination metadata, never records. */
export class DemoService {
  private channel: BroadcastChannel | null = null;
  private session: Session | null = null;
  private listeners = new Set<() => void>();
  private seen = new Set<string>();
  private tab = crypto.randomUUID();
  private timer: ReturnType<typeof setInterval> | null = null;
  private joinTimer: ReturnType<typeof setTimeout> | null = null;
  private closedSessions = new Set<string>();
  private lastActivitySent = 0;
  private clock = 0;
  private latestEpoch: Stamp = { at: 0, tab: "" };
  private pendingRefresh = false;
  private lastPhase: DemoState["phase"] = "active";
  private state: DemoState = {
    ready: false,
    active: false,
    blocked: false,
    items: [],
    phase: "active",
    resetKey: 0,
    error: null,
  };
  constructor(
    private onEnd: (expired: boolean) => void,
    private onReset: (reason: "start" | "restart" | "refresh") => void,
  ) {}
  getSnapshot = () => this.state;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  private emit(extra: Partial<DemoState> = {}) {
    this.state = {
      ...this.state,
      active: !!this.session,
      items: this.session
        ? Object.values(this.session.records).flatMap((r) =>
            r.item ? [r.item as CalendarItem] : [],
          )
        : [],
      ...extra,
    };
    this.listeners.forEach((fn) => fn());
  }
  private stamp(): Stamp {
    this.clock = Math.max(Date.now(), this.clock + 1);
    return { at: this.clock, tab: this.tab };
  }
  private send(data: Payload) {
    this.channel?.postMessage({
      ...data,
      version: 1,
      sender: this.tab,
      messageId: crypto.randomUUID(),
    });
  }
  private validSession(s: Session) {
    return (
      !this.closedSessions.has(s.id) &&
      !newer(this.latestEpoch, s.epoch) &&
      demoPhase(s, Date.now()) !== "expired"
    );
  }
  private setMarker() {
    try {
      if (this.session) sessionStorage.setItem(MARKER, this.session.id);
      else sessionStorage.removeItem(MARKER);
    } catch {
      /* Metadata only. */
    }
  }
  initialize() {
    const nav = performance.getEntriesByType("navigation")[0];
    let marker = false;
    try {
      marker = !!sessionStorage.getItem(MARKER);
    } catch {
      /* Optional browser metadata may be unavailable. */
    }
    this.pendingRefresh = marker && !!nav && "type" in nav && nav.type === "reload";
    if (typeof BroadcastChannel === "function") {
      this.channel = new BroadcastChannel("calios-demo-v1");
      this.channel.onmessage = (e: MessageEvent<unknown>) => this.receive(e.data);
      this.send({ type: "request", requestId: this.tab });
    }
    this.joinTimer = setTimeout(() => {
      if (this.pendingRefresh) {
        this.pendingRefresh = false;
        this.reset("refresh");
      } else {
        this.setMarker();
        this.emit({ ready: true });
      }
    }, 250);
    this.timer = setInterval(() => this.tick(), 1000);
    window.addEventListener("pagehide", this.release);
    window.addEventListener("storage", this.ownershipChanged);
  }
  private receive(raw: unknown) {
    const result = messageSchema.safeParse(raw);
    if (!result.success) return;
    const m = result.data;
    if (m.sender === this.tab || this.seen.has(m.messageId)) return;
    this.seen.add(m.messageId);
    if (this.seen.size > 2000) this.seen.delete(this.seen.values().next().value ?? "");
    if (m.type === "request") {
      if (this.session && this.validSession(this.session))
        this.send({ type: "snapshot", target: m.requestId, session: this.session });
      return;
    }
    if (m.type === "snapshot") {
      if (m.target !== this.tab || !this.validSession(m.session)) return;
      if (this.pendingRefresh) {
        this.pendingRefresh = false;
        this.reset("refresh");
        return;
      }
      if (!this.session) this.adopt(m.session);
      else if (this.session.id === m.session.id) {
        this.merge(m.session.records);
        this.session.activityAt = Math.max(this.session.activityAt, m.session.activityAt);
      } else if (newer(m.session.epoch, this.session.epoch)) this.adopt(m.session);
      this.setMarker();
      this.emit({ ready: true });
      return;
    }
    if (m.type === "reset") {
      if (
        !this.validSession(m.session) ||
        (this.session && !newer(m.session.epoch, this.session.epoch))
      )
        return;
      this.adopt(m.session);
      this.pendingRefresh = false;
      this.lastPhase = "active";
      this.setMarker();
      this.emit({ ready: true, phase: "active", resetKey: this.state.resetKey + 1 });
      this.onReset(m.reason);
      return;
    }
    if (!this.session || m.sessionId !== this.session.id) return;
    if (m.type === "change") {
      if (this.validSession(this.session)) {
        this.merge(m.records);
        this.emit();
      }
    } else if (m.type === "activity") {
      this.session.activityAt = Math.max(this.session.activityAt, Math.min(m.at, Date.now()));
      this.tick();
    } else if (m.type === "end") this.finish(m.expired, false);
  }
  private adopt(next: Session) {
    if (this.session && this.session.id !== next.id) this.closedSessions.add(this.session.id);
    this.session = next;
    this.latestEpoch = next.epoch;
    this.clock = Math.max(
      this.clock,
      next.epoch.at,
      ...Object.values(next.records).map((r) => r.stamp.at),
    );
  }
  private merge(records: Record<string, z.infer<typeof recordSchema>>) {
    if (!this.session) return;
    for (const [id, incoming] of Object.entries(records)) {
      const current = this.session.records[id];
      if (!current || newer(incoming.stamp, current.stamp)) this.session.records[id] = incoming;
      this.clock = Math.max(this.clock, incoming.stamp.at);
    }
  }
  private acquire(): boolean {
    if (this.channel) return true;
    try {
      const lock = JSON.parse(localStorage.getItem(LOCK) ?? "null") as {
        tab?: string;
        at?: number;
      } | null;
      if (
        lock &&
        lock.tab !== this.tab &&
        typeof lock.at === "number" &&
        Date.now() - lock.at < 120000
      ) {
        this.emit({ ready: true, blocked: true });
        return false;
      }
      localStorage.setItem(LOCK, JSON.stringify({ tab: this.tab, at: Date.now() }));
      return true;
    } catch {
      this.emit({
        ready: true,
        blocked: true,
        error: "Demo tab coordination isn't available in this browser.",
      });
      return false;
    }
  }
  start() {
    if (this.session) return true;
    if (!this.acquire()) return false;
    this.reset("start");
    return true;
  }
  restart() {
    if (this.session) this.reset("restart");
  }
  private reset(reason: "start" | "restart" | "refresh") {
    if (!this.acquire()) return;
    const now = Date.now(),
      stamp = this.stamp();
    if (this.session) this.closedSessions.add(this.session.id);
    this.latestEpoch = stamp;
    this.session = {
      id: crypto.randomUUID(),
      startedAt: now,
      activityAt: now,
      epoch: stamp,
      records: Object.fromEntries(
        createSampleItems(new Date(now)).map((item) => [item.id, { item, stamp }]),
      ),
    };
    this.lastPhase = "active";
    this.setMarker();
    this.emit({
      ready: true,
      blocked: false,
      error: null,
      phase: "active",
      resetKey: this.state.resetKey + 1,
    });
    this.send({ type: "reset", session: this.session, reason });
    this.onReset(reason);
  }
  setItems(update: CalendarItem[] | ((previous: CalendarItem[]) => CalendarItem[])) {
    if (!this.session || !this.validSession(this.session)) return;
    const previous = this.state.items;
    const next = typeof update === "function" ? update(previous) : update;
    const old = new Map(previous.map((i) => [i.id, i]));
    const records: Record<string, RecordValue> = {};
    for (const item of next) {
      if (old.get(item.id) !== item) records[item.id] = { item, stamp: this.stamp() };
      old.delete(item.id);
    }
    for (const id of old.keys()) records[id] = { item: null, stamp: this.stamp() };
    if (!Object.keys(records).length) return;
    this.merge(records);
    this.send({ type: "change", sessionId: this.session.id, records });
    this.activity(true);
    this.emit();
  }
  create(item: CalendarItem) {
    this.setItems((p) => [...p, item]);
  }
  update(item: CalendarItem) {
    this.setItems((p) => p.map((i) => (i.id === item.id ? item : i)));
  }
  delete(id: string) {
    this.setItems((p) => p.filter((i) => i.id !== id));
  }
  activity(force = false) {
    if (!this.session) return;
    const now = Date.now();
    if (demoPhase(this.session, now) === "expired") {
      this.finish(true, true);
      return;
    }
    this.session.activityAt = now;
    if (force || now - this.lastActivitySent >= 1000) {
      this.send({ type: "activity", sessionId: this.session.id, at: now });
      this.lastActivitySent = now;
    }
    this.tick();
  }
  private tick() {
    if (!this.session) return;
    const phase = demoPhase(this.session, Date.now());
    if (phase === "expired") {
      this.finish(true, true);
      return;
    }
    if (phase !== this.lastPhase) {
      this.lastPhase = phase;
      this.emit({ phase });
    }
    if (!this.channel && !this.acquire()) this.finish(false, false);
  }
  exit() {
    this.finish(false, true);
  }
  private finish(expired: boolean, broadcast: boolean) {
    if (!this.session) return;
    if (broadcast) this.send({ type: "end", sessionId: this.session.id, expired });
    this.closedSessions.add(this.session.id);
    this.session = null;
    this.setMarker();
    this.release();
    this.emit({ active: false, phase: "active", resetKey: this.state.resetKey + 1 });
    this.onEnd(expired);
  }
  private ownershipChanged = (e: StorageEvent) => {
    if (!this.channel && this.session && e.key === LOCK && e.newValue) {
      try {
        const lock = JSON.parse(e.newValue) as { tab?: string };
        if (lock.tab !== this.tab) {
          this.finish(false, false);
          this.emit({ blocked: true });
        }
      } catch {
        /* Optional browser metadata may be unavailable. */
      }
    }
  };
  private release = () => {
    if (this.channel) return;
    try {
      const lock = JSON.parse(localStorage.getItem(LOCK) ?? "null") as { tab?: string } | null;
      if (lock?.tab === this.tab) localStorage.removeItem(LOCK);
    } catch {
      /* Optional browser metadata may be unavailable. */
    }
  };
  dispose() {
    if (this.timer) clearInterval(this.timer);
    if (this.joinTimer) clearTimeout(this.joinTimer);
    window.removeEventListener("pagehide", this.release);
    window.removeEventListener("storage", this.ownershipChanged);
    this.release();
    this.channel?.close();
    this.listeners.clear();
  }
}
