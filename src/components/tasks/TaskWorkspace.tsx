import { useState } from "react";
import { useNavigate, getRouteApi } from "@tanstack/react-router";
import { addDays, format, parseISO, startOfDay } from "date-fns";
import {
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  Check,
  Circle,
  CalendarDays,
  Clock3,
  Inbox,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Moon,
  Sun,
  ArrowUpRight,
  ListTodo,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useWorkspace, DemoMenu } from "@/components/layout/AppShell";
import {
  taskSections,
  groupTasks,
  scheduleLabel,
  applySchedule,
  type TaskSection,
  type CalendarItem,
} from "@/data/calendar";
import { TaskDialog } from "./TaskForm";
import { TaskDetails } from "./TaskDetails";
import { useTaskActions } from "./use-task-actions";
const taskRoute = getRouteApi("/tasks");
export function TaskWorkspace() {
  const { items, dark, setDark, setSchedulingId, demo } = useWorkspace();
  const navigate = useNavigate();
  const taskNavigate = taskRoute.useNavigate();
  const { q } = taskRoute.useSearch();
  const groups = groupTasks(items, q);
  const allGroups = groupTasks(items, "");
  const taskCount = items.filter((i) => i.task).length;
  const completed = allGroups.completed.length;
  const progress = taskCount ? Math.round((completed / taskCount) * 100) : 0;
  const actions = useTaskActions();
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [selected, setSelected] = useState<{ id: string; edit: boolean } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [open, setOpen] = useState<Record<TaskSection, boolean>>({
    today: true,
    upcoming: true,
    overdue: true,
    unscheduled: true,
    completed: true,
  });
  const [quickSection, setQuickSection] = useState<TaskSection | null>(null);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickDate, setQuickDate] = useState("");
  const [quickError, setQuickError] = useState("");
  const item = items.find((i) => i.id === selected?.id);
  const scrollTo = (s: TaskSection) => {
    setOpen((p) => ({ ...p, [s]: true }));
    requestAnimationFrame(() =>
      document.getElementById(`tasks-${s}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const schedule = (t: CalendarItem) => {
    setSchedulingId(t.id);
    void navigate({ to: "/" });
  };
  const quickContext = (s: TaskSection) => {
    if (s === "completed") return;
    setQuickSection(s);
    setQuickDate(s === "upcoming" ? format(addDays(new Date(), 1), "yyyy-MM-dd") : "");
    setQuickError("");
    requestAnimationFrame(() => document.getElementById("task-quick-add")?.focus());
  };
  const updateSearch = (value: string) => {
    void taskNavigate({ search: { q: value }, replace: true, resetScroll: false });
  };
  const selectTask = (id: string, edit: boolean) => {
    if (selected?.id === id && !edit) return;
    if (detailsDirty && !window.confirm("Discard unsaved changes?")) return;
    setDetailsDirty(false);
    setSelected({ id, edit });
  };
  const selectedClose = () => {
    const id = selected?.id;
    setDetailsDirty(false);
    setSelected(null);
    requestAnimationFrame(() => {
      if (id) document.getElementById(`task-open-${id}`)?.focus({ preventScroll: true });
    });
  };
  return (
    <>
      <header className="workspace-heading task-heading">
        <div>
          <h1>Tasks</h1>
          <p>A little progress, every day.</p>
        </div>
        <div className="task-header-actions">
          <label className="task-search">
            <Search />
            <input
              aria-label="Search tasks"
              value={q}
              onChange={(e) => updateSearch(e.target.value)}
              placeholder="Search tasks"
            />
            {q && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear search"
                onClick={() => updateSearch("")}
              >
                <X />
              </Button>
            )}
          </label>
          <Button
            variant="ghost"
            size="icon"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
          <DemoMenu />
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            <span>Create Task</span>
          </Button>
        </div>
      </header>
      <div className="tasks-layout">
        <div className="tasks-scroll" id="task-list-scroll">
          <form
            className="quick-add"
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTitle.trim()) {
                setQuickError("Add a task title.");
                return;
              }
              const day =
                quickSection === "today"
                  ? startOfDay(new Date())
                  : quickDate
                    ? parseISO(quickDate)
                    : null;
              if (
                (quickSection === "overdue" || quickSection === "upcoming") &&
                day &&
                day < startOfDay(new Date())
              ) {
                setQuickError("Choose today or a future date, or leave it unscheduled.");
                return;
              }
              const base: CalendarItem = {
                id: crypto.randomUUID(),
                title: quickTitle.trim(),
                category: "work",
                task: true,
                completed: false,
                createdAt: new Date(),
              };
              actions.create(applySchedule(base, day ? { date: day } : null));
              setQuickTitle("");
              setQuickError("");
            }}
          >
            <Plus />
            <input
              id="task-quick-add"
              aria-label="Quick Add task"
              value={quickTitle}
              maxLength={500}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={
                quickSection === "today"
                  ? "Add a task for today…"
                  : quickSection
                    ? `Add a task to ${quickSection}…`
                    : "Add a task. Make a little space for it later."
              }
            />
            {quickSection && (
              <span className="quick-context">
                {quickSection === "overdue" ? "Choose a date" : quickSection}
                <Button
                  variant="ghost"
                  type="button"
                  size="icon"
                  aria-label="Clear quick add section"
                  onClick={() => {
                    setQuickSection(null);
                    setQuickDate("");
                  }}
                >
                  <X />
                </Button>
              </span>
            )}
            {(quickSection === "upcoming" || quickSection === "overdue") && (
              <input
                className="quick-date"
                aria-label="Quick Add schedule date"
                type="date"
                min={format(new Date(), "yyyy-MM-dd")}
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
              />
            )}
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              title="Add task"
              aria-label="Add quick task"
            >
              <ArrowUpRight />
            </Button>
          </form>
          {quickError && (
            <p role="alert" className="form-error mb-4">
              {quickError}
            </p>
          )}
          <section className="task-overview" aria-label="Task overview">
            {[
              {
                label: "Pending",
                count: taskCount - completed,
                section: "today" as const,
                icon: Circle,
              },
              {
                label: "Due Today",
                count: allGroups.today.length,
                section: "today" as const,
                icon: CalendarDays,
              },
              {
                label: "Overdue",
                count: allGroups.overdue.length,
                section: "overdue" as const,
                icon: Clock3,
              },
              { label: "Completed", count: completed, section: "completed" as const, icon: Check },
            ].map(({ label, count, section, icon: Icon }) => (
              <Button
                variant="outline"
                key={label}
                className={`task-summary summary-${section}`}
                onClick={() => scrollTo(section)}
              >
                <span className="summary-top">
                  <span>{label}</span>
                  <Icon />
                </span>
                <strong>{count}</strong>
              </Button>
            ))}
          </section>
          <div className="task-progress">
            <div>
              <span>Completion progress</span>
              <strong>{progress}%</strong>
            </div>
            <Progress value={progress} aria-label="Completion progress" />
          </div>
          {q && Object.values(groups).every((g) => !g.length) && (
            <div className="empty-search">
              <Search />
              <h2>No matching tasks</h2>
              <p>No titles or notes match “{q}”.</p>
              <Button variant="link" onClick={() => updateSearch("")}>
                Clear search
              </Button>
            </div>
          )}
          {demo.error && (
            <div role="alert" className="task-inline-error">
              <p>{demo.error}</p>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Retry
              </Button>
            </div>
          )}
          <div className="task-sections">
            {taskSections.map((section) => (
              <section className="task-section" id={`tasks-${section.id}`} key={section.id}>
                <header>
                  <Button
                    variant="ghost"
                    className="task-section-toggle"
                    aria-expanded={open[section.id]}
                    aria-controls={`task-section-${section.id}`}
                    onClick={() => setOpen((p) => ({ ...p, [section.id]: !p[section.id] }))}
                  >
                    {open[section.id] ? <ChevronDown /> : <ChevronRight />}
                    <h2>{section.label}</h2>
                    <span>{groups[section.id].length}</span>
                  </Button>
                  {section.id !== "completed" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Quick add to ${section.label}`}
                      title={`Quick add to ${section.label}`}
                      onClick={() => quickContext(section.id)}
                    >
                      <Plus />
                    </Button>
                  )}
                </header>
                {open[section.id] && (
                  <div id={`task-section-${section.id}`}>
                    {groups[section.id].map((task) => (
                      <div
                        className={`task-row ${task.completed ? "is-completed" : ""} ${selected?.id === task.id ? "is-selected" : ""}`}
                        key={task.id}
                        onClick={() => selectTask(task.id, false)}
                      >
                        <input
                          type="checkbox"
                          className="task-checkbox"
                          aria-label={`Complete ${task.title}`}
                          checked={!!task.completed}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => actions.complete(task.id)}
                        />
                        <Button
                          variant="ghost"
                          id={`task-open-${task.id}`}
                          className="task-row-content"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectTask(task.id, false);
                          }}
                        >
                          <span className="task-row-title">{task.title}</span>
                          {task.notes && <span className="task-row-notes">{task.notes}</span>}
                        </Button>
                        <span
                          className={`task-row-date ${section.id === "overdue" ? "is-overdue" : ""}`}
                        >
                          <CalendarDays />
                          {scheduleLabel(task)}
                        </span>
                        <div className="task-hover-actions" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit task"
                            aria-label={`Edit ${task.title}`}
                            onClick={() => selectTask(task.id, true)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Schedule task"
                            aria-label={`Schedule ${task.title}`}
                            onClick={() => schedule(task)}
                          >
                            <CalendarDays />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete task"
                            aria-label={`Delete ${task.title}`}
                            onClick={() => actions.remove(task)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                        <div className="task-mobile-actions" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for ${task.title}`}
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => selectTask(task.id, true)}>
                                <Pencil />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => schedule(task)}>
                                <CalendarDays />
                                Schedule
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => actions.remove(task)}>
                                <Trash2 />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))}
                    {!groups[section.id].length && (
                      <div className="task-empty">
                        <span>
                          {section.id === "completed" ? (
                            <Check />
                          ) : section.id === "unscheduled" ? (
                            <Inbox />
                          ) : (
                            <ListTodo />
                          )}
                        </span>
                        <p>{q ? "No matching tasks in this section." : section.empty}</p>
                        {!q && section.id !== "completed" && (
                          <Button variant="link" onClick={() => quickContext(section.id)}>
                            <Plus />
                            Add task
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
        {item && (
          <TaskDetails
            key={`${item.id}-${selected?.edit}`}
            item={item}
            onDirtyChange={setDetailsDirty}
            initialEdit={selected?.edit ?? false}
            onClose={selectedClose}
            onSchedule={schedule}
          />
        )}
      </div>
      {createOpen && <TaskDialog onClose={() => setCreateOpen(false)} />}
    </>
  );
}
