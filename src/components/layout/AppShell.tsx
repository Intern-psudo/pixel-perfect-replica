import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  ListTodo,
  Inbox,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarCheck,
  UserRound,
  RotateCcw,
  LogOut,
  LogIn,
  Clock3,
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
  initialView,
  type CalendarItem,
  type CalendarView,
  type Category,
} from "@/data/calendar";
import { DemoService, type DemoState } from "@/demo/service";
import { toast } from "sonner";
import { AccessScreen } from "@/components/auth/AuthPage";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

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
  demo: DemoState;
  explore: (preserveDestination?: boolean) => void;
  restartDemo: () => void;
  exitDemo: () => void;
  continueDemo: () => void;
  schedulingId: string | null;
  setSchedulingId: (id: string | null) => void;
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
      <Link to="/" className="brand" aria-label="Calios calendar home">
        <span className="brand-mark">
          <CalendarCheck strokeWidth={1.8} />
        </span>
        <span className="brand-name">Calios</span>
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
          Demo workspace
        </div>
        <DemoMenu expanded />
      </div>
    </aside>
  );
}
export function DemoMenu({ expanded = false }: { expanded?: boolean }) {
  const { restartDemo, exitDemo } = useWorkspace();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={expanded ? "profile demo-profile" : "demo-menu-trigger"}
          aria-label="Demo profile menu"
        >
          <span className="avatar">
            <UserRound size={18} />
          </span>
          {expanded && (
            <span className="profile-info">
              <span className="profile-name block">Demo User</span>
              <span className="demo-badge">Demo Mode</span>
            </span>
          )}
          <ChevronDown size={14} />
          {!expanded && <span className="demo-badge compact-demo-badge">Demo</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>
          Demo User <span className="demo-badge">Demo Mode</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={restartDemo}>
          <RotateCcw />
          Restart Demo
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/signin">
            <LogIn />
            Sign In
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={exitDemo}>
          <LogOut />
          Exit Demo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
const emptyDemo: DemoState = {
  ready: false,
  active: false,
  blocked: false,
  items: [],
  phase: "active",
  resetKey: 0,
  error: null,
};
export function AppShell({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date());
  const [view, updateView] = useState<CalendarView>("Week");
  const [visible, setVisible] = useState<Category[]>(["work", "personal", "other", "deadline"]);
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(true);
  const [demo, setDemo] = useState<DemoState>(emptyDemo);
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const service = useRef<DemoService | null>(null);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    const resetPresentation = () => {
      setDate(new Date());
      updateView(initialView(window.innerWidth));
      setAgendaOpen(window.innerWidth > 1050);
      setVisible(["work", "personal", "other", "deadline"]);
      setCollapsed(false);
      setSchedulingId(null);
      try {
        sessionStorage.removeItem("feed-calendar-view");
      } catch {
        /* Optional browser metadata may be unavailable. */
      }
    };
    const adapter = new DemoService(
      (expired) => {
        toast.dismiss();
        if (expired) toast.info("Your demo session has ended.");
        void navigate({ to: "/signin", search: {}, ignoreBlocker: true });
      },
      (reason) => {
        toast.dismiss();
        resetPresentation();
        if (reason === "restart") {
          toast.dismiss();
          toast.success("Demo restarted.");
          void navigate({ to: "/", search: {}, ignoreBlocker: true });
        }
      },
    );
    service.current = adapter;
    const unsubscribe = adapter.subscribe(() => setDemo(adapter.getSnapshot()));
    adapter.initialize();
    updateView(initialView(window.innerWidth));
    setAgendaOpen(window.innerWidth > 1050);
    const activity = () => adapter.activity();
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    window.addEventListener("input", activity);
    window.addEventListener("wheel", activity, { passive: true });
    return () => {
      unsubscribe();
      adapter.dispose();
      service.current = null;
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("input", activity);
      window.removeEventListener("wheel", activity);
    };
  }, [navigate]);
  useEffect(() => {
    document.documentElement.dataset["theme"] = dark ? "dark" : "light";
  }, [dark]);
  const setItems: WorkspaceState["setItems"] = (update) => service.current?.setItems(update);
  const setView = (next: CalendarView) => {
    updateView(next);
  };
  const explore = (preserveDestination = false) => {
    if (!service.current?.start()) {
      void navigate({ to: "/", search: {} });
      return;
    }
    if (!preserveDestination || !["/tasks", "/inbox", "/settings"].includes(pathname))
      void navigate({ to: "/", search: {} });
  };
  const authRoute = ["/signin", "/signup", "/forgot-password", "/terms", "/privacy"].includes(
    pathname,
  );
  const workspaceRoute = ["/", "/tasks", "/inbox", "/settings"].includes(pathname);
  return (
    <WorkspaceContext.Provider
      value={{
        date,
        setDate,
        view,
        setView,
        items: demo.items,
        setItems,
        visible,
        setVisible,
        dark,
        setDark,
        collapsed,
        setCollapsed,
        agendaOpen,
        setAgendaOpen,
        ready: demo.ready,
        demo,
        explore,
        restartDemo: () => service.current?.restart(),
        exitDemo: () => service.current?.exit(),
        continueDemo: () => service.current?.activity(true),
        schedulingId,
        setSchedulingId,
      }}
    >
      {!demo.ready ? (
        <div className="demo-loading" aria-label="Loading workspace">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : demo.blocked && !authRoute ? (
        <AccessScreen restricted />
      ) : authRoute || !workspaceRoute || (pathname === "/" && !demo.active) ? (
        children
      ) : !demo.active ? (
        <AccessScreen />
      ) : (
        <div className={`workspace-shell ${collapsed ? "collapsed-nav" : ""}`} key={demo.resetKey}>
          <Sidebar />
          <main className="main-workspace">{children}</main>
          <Navigation mobile />
        </div>
      )}
      {demo.active && demo.phase !== "active" && (
        <div role="alert" className="demo-warning">
          <Clock3 />
          <div>
            <strong>
              {demo.phase === "maximum-warning"
                ? "Your demo session will end in 2 minutes."
                : "Your demo will reset in 2 minutes due to inactivity."}
            </strong>
            <div className="flex gap-2 mt-3">
              {demo.phase === "inactivity-warning" && (
                <Button size="sm" onClick={() => service.current?.activity(true)}>
                  Continue Demo
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => service.current?.exit()}>
                Exit Demo
              </Button>
            </div>
          </div>
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}
