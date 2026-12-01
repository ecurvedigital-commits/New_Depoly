import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CircleCheck,
  Download,
  FolderGit2,
  Loader2,
  RefreshCw,
  Send,
  User,
} from "lucide-react";
import {
  assignTrainerClientProject,
  getTrainerClientProjectAssignments,
  getTrainerClientProjects,
  getTrainerEmployees,
} from "../../service/api/trainerService";
import { updateClientProjectProgress } from "../../service/api/clientProject";

const getId = (item) => item?._id || item?.id;

const getEmployeeIds = (assignedEmployees = []) =>
  (Array.isArray(assignedEmployees) ? assignedEmployees : []).map((employee) =>
    typeof employee === "string" ? employee : getId(employee),
  );

const getAssignedEmployeeNames = (assignedEmployees, employees) =>
  (Array.isArray(assignedEmployees) ? assignedEmployees : [])
    .map((assignedEmployee) => {
      if (typeof assignedEmployee === "object" && assignedEmployee?.name) {
        return assignedEmployee.name;
      }
      const employeeId =
        typeof assignedEmployee === "string"
          ? assignedEmployee
          : getId(assignedEmployee);
      const employee = employees.find((item) => getId(item) === employeeId);
      return employee?.name || employee?.email || employeeId;
    })
    .filter(Boolean);

const isProjectComplete = (project) =>
  String(project?.status || "").toLowerCase() === "completed" ||
  project?.isCompleted === true ||
  Boolean(project?.completedAt) ||
  Number(project?.completionPercentage) >= 100;

const getProjectRows = (response) =>
  [
    response?.data?.clientProjects,
    response?.data?.projects,
    response?.data?.assignments,
    response?.data,
    response?.clientProjects,
    response?.projects,
    response?.assignments,
  ].find(Array.isArray) || [];

const getRelatedProjectId = (project) => {
  const related =
    project?.clientProjectId ||
    project?.projectId ||
    project?.clientProject ||
    project?.project;
  return related && typeof related === "object"
    ? getId(related)
    : related || getId(project);
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const TlProjects = () => {
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingProjectId, setSavingProjectId] = useState("");
  const [completingProjectId, setCompletingProjectId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [clientProjectsResult, assignedProjectsResult, employeesResult] =
        await Promise.allSettled([
          getTrainerClientProjects(),
          getTrainerClientProjectAssignments(),
          getTrainerEmployees(),
        ]);
      if (clientProjectsResult.status === "rejected") {
        throw clientProjectsResult.reason;
      }
      const clientProjectsResponse = clientProjectsResult.value;
      if (clientProjectsResponse?.success === false) {
        throw new Error(
          clientProjectsResponse.message || "Unable to load client projects.",
        );
      }

      const clientProjects = getProjectRows(clientProjectsResponse);
      const loadWarnings = [];
      const assignmentsResponse =
        assignedProjectsResult.status === "fulfilled"
          ? assignedProjectsResult.value
          : null;
      const projectAssignments =
        assignedProjectsResult.status === "rejected" ||
        assignmentsResponse?.success === false
          ? []
          : getProjectRows(assignmentsResponse);
      if (
        assignedProjectsResult.status === "rejected" ||
        assignmentsResponse?.success === false
      ) {
        loadWarnings.push("Existing project assignments could not be loaded.");
      }
      const employeesResponse =
        employeesResult.status === "fulfilled" ? employeesResult.value : null;
      const loadedEmployees =
        employeesResult.status === "rejected" ||
        employeesResponse?.success === false
          ? []
          : Array.isArray(employeesResponse?.employees)
            ? employeesResponse.employees
            : Array.isArray(employeesResponse?.data)
              ? employeesResponse.data
              : Array.isArray(employeesResponse?.data?.employees)
                ? employeesResponse.data.employees
              : [];
      if (
        employeesResult.status === "rejected" ||
        employeesResponse?.success === false
      ) {
        loadWarnings.push("Employee list could not be loaded.");
      }
      const loadedProjects = clientProjects.map((clientProject) => {
        const projectId = getId(clientProject);
        const matchingAssignments = projectAssignments.filter(
          (assignment) =>
            getRelatedProjectId(assignment) === projectId ||
            (assignment.clientName === clientProject.clientName &&
              assignment.projectName === clientProject.projectName),
        );
        return {
          ...clientProject,
          assignedEmployees: matchingAssignments
            .map(
              (assignment) =>
                assignment.employeeId ||
                assignment.employee ||
                assignment.assignedEmployee,
            )
            .filter(Boolean),
        };
      });

      setProjects(loadedProjects);
      setEmployees(loadedEmployees);
      setSelectedProjectId((current) =>
        loadedProjects.some((project) => getId(project) === current)
          ? current
          : "",
      );
      setError(loadWarnings.join(" "));
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load trainer projects."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
  }, []);

  const handleAssign = async (event) => {
    event.preventDefault();
    const project = projects.find(
      (item) => getId(item) === selectedProjectId,
    );
    if (!project || !selectedEmployeeId) {
      setError("Select a project and an employee before assigning.");
      return;
    }
    if (isProjectComplete(project)) {
      setError("Completed projects cannot be assigned.");
      return;
    }

    const projectId = getId(project);
    const previouslyAssignedIds = getEmployeeIds(project.assignedEmployees);
    if (previouslyAssignedIds.includes(selectedEmployeeId)) {
      setError("This employee is already assigned to the selected project.");
      return;
    }

    setSavingProjectId(projectId);
    setError("");
    setSuccess("");

    try {
      const response = await assignTrainerClientProject(
        projectId,
        selectedEmployeeId,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Unable to assign this project.");
      }
      const updatedProject = response?.project || response?.data?.project;
      const assignedEmployee =
        response?.assignment?.employeeId ||
        response?.data?.assignment?.employeeId ||
        employees.find((employee) => getId(employee) === selectedEmployeeId) ||
        selectedEmployeeId;
      setProjects((previous) =>
        previous.map((item) =>
          getId(item) === projectId
            ? {
                ...item,
                ...(updatedProject || {}),
                _id: projectId,
                assignedEmployees:
                  updatedProject?.assignedEmployees ||
                  [...(item.assignedEmployees || []), assignedEmployee],
              }
            : item,
        ),
      );
      setSelectedEmployeeId("");
      setSuccess(response?.message || "Project assignments saved.");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to assign this project."));
    } finally {
      setSavingProjectId("");
    }
  };

  const handleComplete = async (project) => {
    const projectId = getId(project);
    setCompletingProjectId(projectId);
    setError("");
    setSuccess("");

    try {
      const response = await updateClientProjectProgress(projectId, 100);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to complete this project.");
      }
      const updatedProject = response?.project || response?.data?.project;
      setProjects((previous) =>
        previous.map((item) =>
          getId(item) === projectId
            ? {
                ...item,
                ...updatedProject,
                _id: projectId,
                status: "completed",
                isCompleted: true,
              }
            : item,
        ),
      );
      setSuccess(response?.message || "Project marked as completed.");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to complete this project."));
    } finally {
      setCompletingProjectId("");
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return String(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="trainer" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Trainer Projects" role="trainer" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-black sm:text-2xl">My Projects</h2>
              <p className="mt-1 text-sm text-slate-300">
                View project names, assign employees, and mark finished work complete.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold hover:bg-white/20 disabled:opacity-50"
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {success}
            </div>
          )}

          <form
            onSubmit={handleAssign}
            className="grid gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Client / project</span>
              <select
                value={selectedProjectId}
                onChange={(event) => setSelectedProjectId(event.target.value)}
                disabled={projects.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option
                    key={getId(project)}
                    value={getId(project)}
                    disabled={isProjectComplete(project)}
                  >
                    {project.projectName || project.name || "Untitled project"}
                    {project.clientName ? ` — ${project.clientName}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-2 text-xs font-bold text-slate-700">
              <span>Employee</span>
              <select
                value={selectedEmployeeId}
                onChange={(event) => setSelectedEmployeeId(event.target.value)}
                disabled={employees.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">Select an employee</option>
                {employees.map((employee) => (
                  <option key={getId(employee)} value={getId(employee)}>
                    {employee.name || employee.email}
                    {employee.designation ? ` (${employee.designation})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={
                !selectedProjectId ||
                !selectedEmployeeId ||
                Boolean(savingProjectId)
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingProjectId ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Assign
            </button>
          </form>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              Loading projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="py-24 text-center text-xs text-slate-400">
              No client projects are available.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {projects.map((project) => {
                const projectId = getId(project);
                const completed = isProjectComplete(project);
                const assignedNames = getAssignedEmployeeNames(
                  project.assignedEmployees,
                  employees,
                );

                return (
                  <article
                    key={projectId}
                    className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span
                          className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                            completed
                              ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                              : "border-sky-100 bg-sky-50 text-sky-700"
                          }`}
                        >
                          {completed ? "Completed" : "Active Project"}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Calendar className="h-3.5 w-3.5" />
                          Deadline: {formatDate(project.deadline)}
                        </span>
                      </div>
                      <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                        <FolderGit2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        {project.projectName || project.name || "Untitled project"}
                      </h3>
                      {project.clientName && (
                        <p className="text-xs font-semibold text-slate-500">
                          Client: {project.clientName}
                        </p>
                      )}
                      <p className="text-sm leading-relaxed text-slate-500">
                        {project.description || "No project description provided."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5 font-medium">
                        <User className="h-3.5 w-3.5 text-emerald-600" />
                        Assigned by {project.assignedBy?.name || "Admin"}
                      </span>
                      {project.attachment && (
                        <a
                          href={project.attachment}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 font-bold text-emerald-600 hover:text-emerald-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Attachment
                        </a>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-600">
                          Assigned employees:
                        </span>{" "}
                        {assignedNames.length > 0
                          ? assignedNames.join(", ")
                          : "None"}
                      </div>
                      {completed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                          <CircleCheck className="h-4 w-4" />
                          Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleComplete(project)}
                          disabled={completingProjectId === projectId}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                        >
                          {completingProjectId === projectId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Mark complete
                        </button>
                      )}
                    </div>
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

export default TlProjects;
