import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ListTodo,
  Inbox,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarCheck,
} from "lucide-react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isSameWeek,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Button } from "@/components/ui/button";
import {
  categories,
  createMockItems,
  initialView,
  type CalendarItem,
  type CalendarView,
  type Category,
} from "@/data/calendar";

type WorkspaceState = {
  date: Date;
  setDate: (date: Date) => void;
  view: CalendarView;
  setView: (view: CalendarView) => void;
  items: CalendarItem[];
  setItems: React.Dispatch<React.SetStateAction<CalendarItem[]>>;
  visible: Category[];
  setVisible: React.Dispatch<React.SetStateAction<Category[]>>;
  dark: boolean;
  setDark: (value: boolean) => void;
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  agendaOpen: boolean;
  setAgendaOpen: (value: boolean) => void;
  ready: boolean;
};
const WorkspaceContext = createContext<WorkspaceState | null>(null);
export function useWorkspace() {
  const state = useContext(WorkspaceContext);
  if (!state) throw new Error("Workspace provider is required");
  return state;
}
const links = [
  { to: "/" as const, label: "Calendar", icon: CalendarDays },
  { to: "/tasks" as const, label: "Tasks", icon: ListTodo },
  { to: "/inbox" as const, label: "Inbox", icon: Inbox },
  { to: "/settings" as const, label: "Settings", icon: Settings },
];
function Navigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
      className={mobile ? "mobile-navigation" : "nav-links"}
    >
      {links.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true }}
          activeProps={{ className: "active" }}
          className="nav-link"
        >
          <Icon />
          <span className="nav-label">{label}</span>
          {label === "Inbox" && <span className="nav-count">3</span>}
        </Link>
      ))}
    </nav>
  );
}
function MiniCalendar() {
  const { date, setDate } = useWorkspace();
  const [month, setMonth] = useState(date);
  useEffect(() => setMonth(date), [date]);
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  return (
    <div className="mini-calendar">
      <div className="mini-heading">
        <span>{format(month, "MMMM yyyy")}</span>
        <div className="flex">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            aria-label="Previous mini calendar month"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            aria-label="Next mini calendar month"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="mini-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span className="mini-weekday" key={i}>
            {d}
          </span>
        ))}
        {days.map((day) => (
          <Button
            key={day.toISOString()}
            variant="ghost"
            className={`mini-date ${!isSameMonth(day, month) ? "outside" : ""} ${isSameDay(day, date) ? "selected" : isSameWeek(day, date, { weekStartsOn: 1 }) ? "in-week" : ""}`}
            aria-label={format(day, "EEEE, MMMM d, yyyy")}
            aria-pressed={isSameDay(day, date)}
            onClick={() => setDate(day)}
          >
            {format(day, "d")}
          </Button>
        ))}
      </div>
    </div>
  );
}
function Sidebar() {
  const { visible, setVisible, items } = useWorkspace();
  return (
    <aside className="navigation-sidebar">
      <Link to="/" className="brand" aria-label="feed calendar home">
        <span className="brand-mark">
          <CalendarCheck strokeWidth={1.8} />
        </span>
        <span className="brand-name">
          feed<span className="brand-separator">_</span>calendar
        </span>
      </Link>
      <div className="sidebar-caption">YOUR WORKSPACE</div>
      <Navigation />
      <MiniCalendar />
      <div className="sidebar-caption flex justify-between">
        <span>MY CALENDARS</span>
        <ChevronDown size={12} />
      </div>
      <div className="category-list">
        {categories.map((cat) => (
          <label key={cat.id} className={`category-toggle category-${cat.id}`}>
            <input
              type="checkbox"
              checked={visible.includes(cat.id)}
              onChange={() =>
                setVisible((prev) =>
                  prev.includes(cat.id) ? prev.filter((c) => c !== cat.id) : [...prev, cat.id],
                )
              }
            />
            {cat.label}
            <span>{items.filter((i) => i.category === cat.id && i.start).length}</span>
          </label>
        ))}
      </div>
      <div className="sidebar-bottom">
        <div className="workspace-status">
          <span className="status-dot" />
          Personal workspace
        </div>
        <div className="profile">
          <span className="avatar">JD</span>
          <div className="profile-info">
            <div className="profile-name">Jamie Davis</div>
            <div className="profile-subtitle">Personal account</div>
          </div>
          <ChevronDown size={14} className="ml-auto text-muted-foreground profile-info" />
        </div>
      </div>
    </aside>
  );
}
export function AppShell({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date());
  const [view, updateView] = useState<CalendarView>("Week");
  const [items, setItems] = useState<CalendarItem[]>(() => createMockItems());
  const [visible, setVisible] = useState<Category[]>(["work", "personal", "other", "deadline"]);
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem("feed-calendar-view");
    } catch {}
    updateView(
      saved && ["Day", "Week", "Month", "Agenda"].includes(saved)
        ? (saved as CalendarView)
        : initialView(window.innerWidth),
    );
    setAgendaOpen(window.innerWidth > 1050);
    setReady(true);
  }, []);
  useEffect(() => {
    document.documentElement.dataset["theme"] = dark ? "dark" : "light";
  }, [dark]);
  const setView = (next: CalendarView) => {
    updateView(next);
    try {
      sessionStorage.setItem("feed-calendar-view", next);
    } catch {}
  };
  return (
    <WorkspaceContext.Provider
      value={{
        date,
        setDate,
        view,
        setView,
        items,
        setItems,
        visible,
        setVisible,
        dark,
        setDark,
        collapsed,
        setCollapsed,
        agendaOpen,
        setAgendaOpen,
        ready,
      }}
    >
      <div className={`workspace-shell ${collapsed ? "collapsed-nav" : ""}`}>
        <Sidebar />
        <main className="main-workspace">{children}</main>
        <Navigation mobile />
      </div>
    </WorkspaceContext.Provider>
  );
}
