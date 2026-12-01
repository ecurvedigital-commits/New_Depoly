import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  FolderGit2,
  Loader2,
  RefreshCw,
  UserRound,
  Users,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { getEmployeeClientProjects } from "../../service/api/emp";

const getProjectRows = (response) => {
  const rows = [
    response?.assignments,
    response?.data?.assignments,
    response?.data?.clientProjects,
    response?.data,
    response?.clientProjects,
  ].find(Array.isArray);

  return (rows || []).map((row) => {
    const project =
      row?.clientProject ||
      row?.clientProjectId ||
      row?.project ||
      {};
    return {
      ...project,
      ...row,
      clientProject: project,
      clientName: row?.clientName || project.clientName,
      projectName: row?.projectName || project.projectName,
    };
  });
};

const getPerson = (person) =>
  person && typeof person === "object" ? person : null;

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const EmployeeClientProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchProjects = async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await getEmployeeClientProjects();
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load your projects.");
      }
      setProjects(getProjectRows(response));
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load your projects.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchProjects());
  }, []);

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role="employee" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="My Client Projects" role="employee" />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-black sm:text-2xl">
                Assigned Client Projects
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                View the client projects assigned to you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fetchProjects(true)}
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

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              Loading your projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="py-24 text-center text-xs text-slate-400">
              No client projects have been assigned to you yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {projects.map((project) => {
                const employee = getPerson(project.employeeId);
                const trainer = getPerson(project.trainerId);
                const teamMembers = Array.isArray(project.teamMembers)
                  ? project.teamMembers
                  : [];
                const completionPercentage =
                  project.completionPercentage ??
                  project.clientProject?.completionPercentage;
                const assignedDate = formatDate(project.createdAt);

                return (
                  <article
                    key={project._id || project.id}
                    className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
                  >
                    <div>
                      <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                        <FolderGit2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        {project.projectName || "Untitled project"}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-slate-600">
                        Client: {project.clientName || "—"}
                      </p>
                      {project.description && (
                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                          {project.description}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      {employee && (
                        <div className="flex items-start gap-2 text-xs">
                          <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <div>
                            <p className="font-bold text-slate-700">
                              Assigned employee
                            </p>
                            <p className="mt-0.5 text-slate-600">
                              {employee.name}
                            </p>
                            {employee.email && (
                              <p className="text-slate-400">{employee.email}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {trainer && (
                        <div className="flex items-start gap-2 text-xs">
                          <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                          <div>
                            <p className="font-bold text-slate-700">Trainer</p>
                            <p className="mt-0.5 text-slate-600">
                              {trainer.name}
                            </p>
                            {trainer.email && (
                              <p className="text-slate-400">{trainer.email}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {(project.teamSize != null ||
                      teamMembers.length > 0) && (
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <h4 className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <Users className="h-4 w-4 text-emerald-600" />
                          Team ({project.teamSize ?? teamMembers.length})
                        </h4>
                        {teamMembers.length > 0 && (
                          <ul className="mt-2 space-y-1.5">
                            {teamMembers.map((member) => (
                              <li
                                key={member._id || member.id || member.email}
                                className="text-xs text-slate-600"
                              >
                                {member.name || member.email}
                                {member.designation
                                  ? ` · ${member.designation}`
                                  : ""}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      {completionPercentage != null && (
                        <span>Progress: {completionPercentage}%</span>
                      )}
                      {assignedDate && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          Assigned {assignedDate}
                        </span>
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

export default EmployeeClientProjects;
