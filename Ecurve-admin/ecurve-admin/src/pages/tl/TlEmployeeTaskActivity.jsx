import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Loader2,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  deleteTrainerClientProjectTaskUpload,
  getTrainerClientProjectAssignmentEmployees,
  getTrainerClientProjectTaskUploads,
} from "../../service/api/trainerService";

const getIndiaDate = () =>
  new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

const getId = (item) => item?._id || item?.id;

const getEmployeeRows = (response) => {
  const rows = [
    response?.employees,
    response?.data?.employees,
    response?.data,
  ].find(Array.isArray);
  const uniqueEmployees = new Map();

  (rows || []).forEach((row) => {
    const employee = row?.employeeId || row?.employee || row;
    const employeeId = getId(employee);
    if (employeeId) uniqueEmployees.set(employeeId, employee);
  });

  return Array.from(uniqueEmployees.values());
};

const getProjectGroups = (response) => {
  const groups = [
    response?.projects,
    response?.data?.projects,
    response?.assignments,
    response?.data?.assignments,
    response?.data,
  ].find(Array.isArray);

  return groups || [];
};

const getProjectName = (group) =>
  group?.projectName ||
  group?.clientProjectId?.projectName ||
  group?.clientProject?.projectName ||
  group?.project?.projectName ||
  "Unnamed project";

const getTasks = (group) =>
  [
    group?.uploadedTasks,
    group?.tasks,
    group?.uploads,
  ].find(Array.isArray) || [];

const getTaskLabel = (task) =>
  typeof task === "string"
    ? task
    : task?.title ||
      task?.taskName ||
      task?.name ||
      task?.description ||
      "Uploaded task";

const removeTaskFromSummary = (summary, taskId) => {
  if (!Array.isArray(summary?.projects)) return summary;

  let removed = false;
  const projects = summary.projects.flatMap((group) => {
    const taskField = ["tasks", "uploadedTasks", "uploads"].find((field) =>
      Array.isArray(group?.[field]),
    );
    if (!taskField) return [group];

    const tasks = group[taskField];
    const remainingTasks = tasks.filter((task) => getId(task) !== taskId);
    if (remainingTasks.length === tasks.length) return [group];

    removed = true;
    const taskCount = Math.max(
      0,
      Number(group.taskCount ?? tasks.length) - 1,
    );
    if (taskCount === 0 && remainingTasks.length === 0) return [];

    const updatedGroup = {
      ...group,
      [taskField]: remainingTasks,
      taskCount,
    };
    const messageField = ["message", "summaryMessage", "summary"].find(
      (field) => typeof group[field] === "string",
    );
    if (messageField) {
      const employeeName = summary.employee?.name || "Employee";
      const projectName = getProjectName(group);
      const date = summary.date || "the selected date";
      updatedGroup[messageField] = `${employeeName} uploaded ${taskCount} ${
        taskCount === 1 ? "task" : "tasks"
      } on ${projectName} for ${date}.`;
    }

    return [updatedGroup];
  });

  if (!removed) return summary;

  const totalTasks = Math.max(0, Number(summary.totalTasks ?? 0) - 1);
  return {
    ...summary,
    totalTasks,
    projects,
    ...(totalTasks === 0
      ? { message: "No tasks found for this employee on the selected date" }
      : {}),
  };
};

const TlEmployeeTaskActivity = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getIndiaDate);
  const [summary, setSummary] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    const loadEmployees = async () => {
      try {
        const response = await getTrainerClientProjectAssignmentEmployees();
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load assigned-project employees.",
          );
        }
        if (active) {
          const employeeRows = getEmployeeRows(response);
          setEmployees(employeeRows);
          setSelectedEmployeeId((current) => current || getId(employeeRows[0]));
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              "Unable to load assigned-project employees.",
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
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedEmployeeId || !selectedDate) {
      setError("Select an employee and date to view task uploads.");
      return;
    }

    setError("");
    setSuccess("");
    setSummary(null);
    setLoadingSummary(true);
    try {
      const response = await getTrainerClientProjectTaskUploads(
        selectedEmployeeId,
        selectedDate,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load task uploads.");
      }
      setSummary(response);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load task uploads.",
      );
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleDeleteTask = async (task) => {
    const taskId = getId(task);
    if (!taskId) {
      setError("This upload cannot be deleted because its ID is missing.");
      return;
    }

    const taskLabel = getTaskLabel(task);
    if (
      !window.confirm(
        `Delete "${taskLabel}"? This will remove it from the employee's uploads.`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setDeletingTaskId(taskId);
    try {
      const response = await deleteTrainerClientProjectTaskUpload(taskId);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to delete this upload.");
      }
      setSummary((current) => removeTaskFromSummary(current, taskId));
      setSuccess(response?.message || "Employee upload deleted.");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to delete this upload.",
      );
    } finally {
      setDeletingTaskId("");
    }
  };

  const selectedEmployee = employees.find(
    (employee) => getId(employee) === selectedEmployeeId,
  );
  const resultEmployee = summary?.employee || selectedEmployee;
  const resultDate = summary?.date || selectedDate;
  const projectGroups = summary ? getProjectGroups(summary) : [];
  const totalTaskCount =
    summary?.totalTasks ??
    projectGroups.reduce(
      (total, group) =>
        total + Number(group.taskCount ?? getTasks(group).length),
      0,
    );

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Employee Task Activity" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <div className="rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-6 text-white">
            <h2 className="text-xl font-black sm:text-2xl">
              Employee Task Uploads
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Review active employees&apos; uploads, grouped by project. Dates
              are filtered in India time (UTC+05:30).
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              {success}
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
                onChange={(event) => setSelectedEmployeeId(event.target.value)}
                disabled={loadingEmployees || employees.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">
                  {loadingEmployees
                    ? "Loading active employees..."
                    : "Select active employee"}
                </option>
                {employees.map((employee) => (
                  <option key={getId(employee)} value={getId(employee)}>
                    {employee.name || employee.email}
                    {employee.designation ? ` (${employee.designation})` : ""}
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
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-emerald-500"
              />
            </label>

            <button
              type="submit"
              disabled={
                loadingEmployees ||
                loadingSummary ||
                !selectedEmployeeId ||
                !selectedDate
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingSummary ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              View summary
            </button>
          </form>

          {loadingSummary ? (
            <div className="flex items-center justify-center gap-2 py-20 text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              Loading task uploads...
            </div>
          ) : summary && projectGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white py-16 text-center text-xs text-slate-500 shadow-sm">
              <p className="font-bold text-slate-700">
                {totalTaskCount} task uploads
              </p>
              <p className="mt-2">
                {summary.message ||
                  `No task uploads found for ${
                    resultEmployee?.name || "this employee"
                  } on ${resultDate}.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-5 py-4">
                <p className="text-sm font-bold text-emerald-800">
                  {totalTaskCount} task uploads
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  {resultEmployee?.name || "Selected employee"}
                  {resultEmployee?.designation
                    ? ` · ${resultEmployee.designation}`
                    : ""}
                  {resultEmployee?.email ? ` · ${resultEmployee.email}` : ""}
                  {" · "}
                  {resultDate}
                </p>
              </div>
              {projectGroups.map((group, index) => {
                const tasks = getTasks(group);
                const projectName = getProjectName(group);
                const taskCount = group.taskCount ?? tasks.length;
                const message =
                  group.summaryMessage ||
                  group.summary ||
                  group.message ||
                  `${resultEmployee?.name || "Employee"} uploaded ${taskCount} ${
                    taskCount === 1 ? "task" : "tasks"
                  } on ${projectName} for ${resultDate}.`;

                return (
                  <article
                    key={group._id || group.clientProjectId?._id || `${projectName}-${index}`}
                    className="space-y-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                          <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                          {projectName}
                        </h3>
                        {(group.clientName ||
                          group.clientProjectId?.clientName ||
                          group.clientProject?.clientName) && (
                          <p className="mt-1 text-xs text-slate-500">
                            Client:{" "}
                            {group.clientName ||
                              group.clientProjectId?.clientName ||
                              group.clientProject?.clientName}
                          </p>
                        )}
                      </div>
                      <span className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                        {taskCount} {taskCount === 1 ? "task" : "tasks"}
                      </span>
                    </div>

                    <p className="rounded-2xl bg-slate-50 p-4 text-sm font-medium leading-relaxed text-slate-700">
                      {message}
                    </p>

                    {tasks.length > 0 && (
                      <div>
                        <h4 className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                          <FileText className="h-4 w-4 text-slate-400" />
                          Uploaded tasks
                        </h4>
                        <ul className="space-y-2">
                          {tasks.map((task, taskIndex) => (
                            <li
                              key={task?._id || task?.id || `${getTaskLabel(task)}-${taskIndex}`}
                              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-slate-700">
                                  {getTaskLabel(task)}
                                </p>
                                {task?.description && (
                                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-500">
                                    {task.description}
                                  </p>
                                )}
                                {task?.screenshotUrl && (
                                  <a
                                    href={task.screenshotUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 inline-flex items-center gap-2 text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                                  >
                                    <img
                                      src={task.screenshotUrl}
                                      alt={`Screenshot for ${getTaskLabel(task)}`}
                                      className="h-12 w-16 rounded-lg border border-slate-200 object-cover"
                                    />
                                    View screenshot
                                  </a>
                                )}
                              </div>
                              {(task?.uploadedAt || task?.createdAt) && (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <CalendarDays className="h-3.5 w-3.5" />
                                  {new Date(
                                    task.uploadedAt || task.createdAt,
                                  ).toLocaleString("en-IN", {
                                    timeZone: "Asia/Kolkata",
                                  })}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task)}
                                disabled={Boolean(deletingTaskId)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-bold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                aria-label={`Delete ${getTaskLabel(task)}`}
                              >
                                {deletingTaskId === getId(task) ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                Delete
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <UserRound className="h-3.5 w-3.5" />
                      {resultEmployee?.name || resultEmployee?.email} ·{" "}
                      {resultDate}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TlEmployeeTaskActivity;
