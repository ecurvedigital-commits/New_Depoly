import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Clapperboard,
  Sparkles,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const demoTasks = [
  {
    id: "demo-1",
    topic: "Minku Cabs - short promotional video",
    description:
      "Create a short vertical video introducing the cab service and its routes.",
    taskDate: "24 Nov 2026",
    status: "Assigned",
  },
  {
    id: "demo-2",
    topic: "Product showcase reel",
    description:
      "Record a quick product showcase with a clear opening and call to action.",
    taskDate: "25 Nov 2026",
    status: "In progress",
  },
  {
    id: "demo-3",
    topic: "Social media campaign clips",
    description:
      "Prepare short clips for the current campaign and review the final edits.",
    taskDate: "20 Nov 2026",
    status: "Completed",
  },
];

const statusStyles = {
  Assigned: "bg-sky-50 text-sky-700 border-sky-200",
  "In progress": "bg-amber-50 text-amber-700 border-amber-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const ContentCreatorDashboard = () => {
  const completedCount = demoTasks.filter(
    (task) => task.status === "Completed",
  ).length;
  const pendingCount = demoTasks.length - completedCount;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="content-creator" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Content Creator Dashboard" role="content-creator" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-pink-600 to-orange-500 p-6 text-white shadow-lg shadow-rose-200/50 sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide">
                  <Sparkles className="h-3.5 w-3.5" />
                  Creator workspace
                </span>
                <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Your content tasks
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/85">
                  Review your assigned topics, descriptions, and due dates from
                  one place.
                </p>
              </div>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
                <Clapperboard className="h-8 w-8" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
            Demo tasks are shown for now. Live creator tasks will be connected
            later.
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Total tasks
                </span>
                <span className="rounded-xl bg-sky-50 p-2 text-sky-600">
                  <Clapperboard className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">
                {demoTasks.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  To do / in progress
                </span>
                <span className="rounded-xl bg-amber-50 p-2 text-amber-600">
                  <Clock3 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">
                {pendingCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Completed
                </span>
                <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">
                {completedCount}
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Assigned tasks
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your current content creation task list
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500 shadow-sm">
                {demoTasks.length} tasks
              </span>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {demoTasks.map((task) => (
                <article
                  key={task.id}
                  className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-rose-100 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                        <Clapperboard className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-bold text-slate-900">
                          {task.topic}
                        </h3>
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                          {task.description}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                        statusStyles[task.status]
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5 text-rose-500" />
                    Due {task.taskDate}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ContentCreatorDashboard;
