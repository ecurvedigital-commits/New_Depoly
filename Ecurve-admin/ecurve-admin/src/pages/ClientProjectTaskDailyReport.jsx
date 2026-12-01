import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  FileText,
  Image,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
  getAdminClientProjectTaskDailyReport,
  getAdminProjectUploadProductivityEmployees,
} from "../service/api/dashboard";
import {
  getTrainerClientProjectAssignmentEmployees,
  getTrainerClientProjectTaskDailyReport,
} from "../service/api/trainerService";

const getTodayIndiaDate = () =>
  new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

const getId = (item) => item?._id || item?.id;

const getEmployeeRows = (response) => {
  const rows = [
    response?.employees,
    response?.data?.employees,
    response?.data?.users,
    response?.data,
  ].find(Array.isArray);
  const employees = new Map();

  (rows || []).forEach((row) => {
    const employee =
      row?.employeeId || row?.employee || row?.user || row;
    const id = getId(employee);
    if (id) employees.set(String(id), employee);
  });

  return Array.from(employees.values());
};

const getReportData = (response) =>
  response?.data?.report ||
  response?.report ||
  response?.data ||
  response;

const getArray = (source, keys) =>
  keys.map((key) => source?.[key]).find(Array.isArray) || [];

const getProject = (group) => {
  const project =
    group?.clientProject ||
    group?.clientProjectId ||
    group?.project ||
    group?.projectDetails;
  return project && typeof project === "object" ? project : group;
};

const getProjectName = (group, index = 0) => {
  const project = getProject(group);
  return (
    group?.projectName ||
    project?.projectName ||
    project?.name ||
    project?.title ||
    `Project ${index + 1}`
  );
};

const getClientName = (group) => {
  const project = getProject(group);
  return group?.clientName || project?.clientName || group?.client?.name || "";
};

const getTasks = (group) =>
  getArray(group, [
    "tasks",
    "taskUploads",
    "uploadedTasks",
    "uploads",
    "taskDetails",
    "dailyTasks",
  ]);

const getTeamMembers = (group) =>
  getArray(group, [
    "teamMembers",
    "assignedTeamMembers",
    "employees",
  ]).length > 0
    ? getArray(group, ["teamMembers", "assignedTeamMembers", "employees"])
    : getArray(group?.assignment || group?.projectAssignment, [
        "teamMembers",
        "assignedTeamMembers",
        "employees",
      ]);

const getTaskScreenshots = (task) => {
  const sources = [
    task?.screenshotUrl,
    task?.screenshot,
    task?.imageUrl,
    task?.attachmentUrl,
    ...(Array.isArray(task?.screenshots) ? task.screenshots : []),
  ];
  return sources
    .map((source) =>
      typeof source === "string" ? source : source?.url || source?.secureUrl,
    )
    .filter(Boolean);
};

const formatTaskTime = (value) => {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const getMemberLabel = (member) =>
  typeof member === "string"
    ? member
    : member?.name || member?.email || member?.designation || "";

const DailyProjectTaskReport = ({ role }) => {
  const isAdmin = role === "admin";
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayIndiaDate);
  const [report, setReport] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadEmployees = async () => {
      try {
        const response = isAdmin
          ? await getAdminProjectUploadProductivityEmployees()
          : await getTrainerClientProjectAssignmentEmployees();
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load employees.",
          );
        }
        if (active) setEmployees(getEmployeeRows(response));
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load employees.",
          );
        }
      } finally {
        if (active) setLoadingEmployees(false);
      }
    };

    loadEmployees();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const selectedEmployee = useMemo(
    () => employees.find((employee) => String(getId(employee)) === selectedEmployeeId),
    [employees, selectedEmployeeId],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedEmployeeId) {
      setError("Select an employee to view the daily task report.");
      return;
    }

    setError("");
    setReport(null);
    setLoadingReport(true);
    try {
      const request = isAdmin
        ? getAdminClientProjectTaskDailyReport
        : getTrainerClientProjectTaskDailyReport;
      const response = await request(selectedEmployeeId, selectedDate);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load the task report.");
      }
      setReport(getReportData(response));
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load the task report.",
      );
    } finally {
      setLoadingReport(false);
    }
  };

  const reportEmployee = report?.employee || selectedEmployee;
  const reportDate = report?.date || selectedDate || getTodayIndiaDate();
  const projects = getArray(report, [
    "projects",
    "assignedProjects",
    "projectReports",
  ]);
  const noTaskProjects = getArray(report, [
    "noTaskProjects",
    "projectsWithoutTasks",
  ]);
  const totalTasks =
    report?.totalTasks ??
    projects.reduce((total, project) => total + getTasks(project).length, 0);

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role={isAdmin ? "admin" : "trainer"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title="Daily Project Task Report"
          role={isAdmin ? "admin" : "trainer"}
        />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <section className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-6 text-white">
            <h1 className="text-xl font-black sm:text-2xl">
              Daily Project Task Report
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Review assigned projects, daily task uploads, screenshots, and
              team members for an employee.
            </p>
          </section>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="grid gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Employee</span>
              <select
                value={selectedEmployeeId}
                onChange={(event) => {
                  setSelectedEmployeeId(event.target.value);
                  setReport(null);
                  setError("");
                }}
                disabled={loadingEmployees || employees.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-sky-500 disabled:opacity-60"
              >
                <option value="">
                  {loadingEmployees
                    ? "Loading employees..."
                    : "Select employee"}
                </option>
                {employees.map((employee) => (
                  <option key={getId(employee)} value={getId(employee)}>
                    {employee.name || employee.email || "Employee"}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-sky-500"
              />
            </label>

            <button
              type="submit"
              disabled={
                loadingEmployees || loadingReport || !selectedEmployeeId
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-xs font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingReport ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              View report
            </button>
          </form>

          {loadingEmployees ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
              Loading employees...
            </div>
          ) : employees.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white py-16 text-center text-xs text-slate-500">
              No employees are available for this report.
            </div>
          ) : loadingReport ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
              Loading daily task report...
            </div>
          ) : report ? (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-sky-50 px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-sky-950">
                    {reportEmployee?.name ||
                      reportEmployee?.email ||
                      "Selected employee"}
                  </h2>
                  <p className="mt-1 text-xs text-sky-800">
                    {[reportEmployee?.designation, reportEmployee?.department]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                  <CalendarDays className="h-4 w-4 text-sky-600" />
                  {reportDate}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Assigned projects</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {projects.length + noTaskProjects.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Task uploads</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {totalTasks}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Projects with no tasks</p>
                  <p className="mt-1 text-2xl font-black text-amber-600">
                    {noTaskProjects.length}
                  </p>
                </div>
              </div>

              {projects.length === 0 && noTaskProjects.length === 0 ? (
                <div className="rounded-2xl border border-slate-100 bg-white py-14 text-center text-sm text-slate-500">
                  No assigned projects were returned for this employee.
                </div>
              ) : (
                <div className="grid gap-4 xl:grid-cols-2">
                  {projects.map((group, index) => {
                    const tasks = getTasks(group);
                    const teamMembers = getTeamMembers(group);
                    const projectName = getProjectName(group, index);
                    const clientName = getClientName(group);

                    return (
                      <article
                        key={getId(group) || `${projectName}-${index}`}
                        className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                              <ClipboardCheck className="h-5 w-5 text-sky-600" />
                              {projectName}
                            </h3>
                            {clientName && (
                              <p className="mt-1 text-xs text-slate-500">
                                Client: {clientName}
                              </p>
                            )}
                          </div>
                          <span className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">
                            {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
                          </span>
                        </div>

                        <div>
                          <h4 className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                            <Users className="h-4 w-4 text-slate-400" />
                            Assigned team members
                          </h4>
                          {teamMembers.length === 0 ? (
                            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                              No team members listed.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {teamMembers.map((member, memberIndex) => {
                                const label = getMemberLabel(member);
                                if (!label) return null;
                                return (
                                  <span
                                    key={`${label}-${memberIndex}`}
                                    className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700"
                                  >
                                    {label}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div>
                          <h4 className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                            <FileText className="h-4 w-4 text-slate-400" />
                            Daily tasks
                          </h4>
                          {tasks.length === 0 ? (
                            <p className="rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-500">
                              No task uploads for this project on {reportDate}.
                            </p>
                          ) : (
                            <ul className="space-y-3">
                              {tasks.map((task, taskIndex) => {
                                const screenshots = getTaskScreenshots(task);
                                const taskTitle =
                                  task?.title ||
                                  task?.taskName ||
                                  task?.name ||
                                  "Untitled task";
                                const taskTime = formatTaskTime(
                                  task?.time ||
                                    task?.uploadedAt ||
                                    task?.createdAt ||
                                    task?.submittedAt,
                                );

                                return (
                                  <li
                                    key={getId(task) || `${taskTitle}-${taskIndex}`}
                                    className="rounded-xl border border-slate-100 p-3"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <p className="text-sm font-semibold text-slate-800">
                                        {taskTitle}
                                      </p>
                                      {taskTime && (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                          <Clock3 className="h-3.5 w-3.5" />
                                          {taskTime}
                                        </span>
                                      )}
                                    </div>
                                    {task?.description && (
                                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                                        {task.description}
                                      </p>
                                    )}
                                    {screenshots.length > 0 && (
                                      <div className="mt-3 flex flex-wrap gap-2">
                                        {screenshots.map((screenshot, shotIndex) => (
                                          <a
                                            key={`${screenshot}-${shotIndex}`}
                                            href={screenshot}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="group relative block overflow-hidden rounded-lg border border-slate-200"
                                            aria-label={`Open screenshot for ${taskTitle}`}
                                          >
                                            <img
                                              src={screenshot}
                                              alt={`Task screenshot ${shotIndex + 1}`}
                                              className="h-20 w-28 object-cover transition group-hover:scale-105"
                                            />
                                            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 text-white transition group-hover:bg-slate-950/40">
                                              <Image className="h-4 w-4 opacity-0 group-hover:opacity-100" />
                                            </span>
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {noTaskProjects.length > 0 && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <h3 className="text-sm font-bold text-amber-900">
                    Assigned projects with no tasks ({noTaskProjects.length})
                  </h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {noTaskProjects.map((group, index) => {
                      const projectName = getProjectName(group, index);
                      const clientName = getClientName(group);
                      return (
                        <li
                          key={getId(group) || `no-task-${projectName}-${index}`}
                          className="rounded-xl border border-amber-100 bg-white px-3 py-2.5"
                        >
                          <p className="text-xs font-semibold text-slate-800">
                            {projectName}
                          </p>
                          {clientName && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              Client: {clientName}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-amber-700">
                            No tasks submitted for {reportDate}.
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-14 text-center">
              <ClipboardCheck className="mx-auto h-8 w-8 text-sky-500" />
              <p className="mt-3 text-sm font-bold text-slate-800">
                Choose an employee and date
              </p>
              <p className="mt-1 text-xs text-slate-500">
                The daily report will show assigned projects, submitted tasks,
                and project team members.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DailyProjectTaskReport;
