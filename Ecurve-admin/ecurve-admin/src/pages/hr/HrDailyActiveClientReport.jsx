import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  FileText,
  Building2,
  Calendar,
  Users,
  Search,
  Clock,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getHrActiveClientsReport } from "../../service/api/hr";

const HrDailyActiveClientReport = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedProjectId, setExpandedProjectId] = useState(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await getHrActiveClientsReport();
      if (res?.success && Array.isArray(res.data)) {
        setProjects(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const toggleExpand = (id) => {
    setExpandedProjectId((prev) => (prev === id ? null : id));
  };

  const filteredProjects = projects.filter((p) => {
    const q = searchTerm.toLowerCase();
    const client = p.clientName?.toLowerCase() || "";
    const project = p.projectName?.toLowerCase() || "";
    const assignees = p.tasks?.some((t) =>
      t.assignee?.name?.toLowerCase().includes(q),
    );
    return client.includes(q) || project.includes(q) || assignees;
  });

  return (
    <div className="min-h-screen bg-slate-50/60 flex">
      <Sidebar role="hr" />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Human Resources Portal" role="hr" />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Active Client Responsibility & Task Reports
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live monitoring of employee responsibilities, assigned tasks,
                  and submitted deliverables
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
                {projects.length} Total Projects
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="relative w-full sm:w-80">
                <Search className="h-3.5 w-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by client, project, or employee..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-800 pl-9 pr-3.5 py-2.5 rounded-xl outline-hidden focus:bg-white focus:border-purple-500 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-2.5 text-xs text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                <span>Loading active client reports...</span>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="py-20 text-center text-xs text-slate-400">
                No active client reports found.
              </div>
            ) : (
              <div className="space-y-5">
                {filteredProjects.map((project) => {
                  const isExpanded = expandedProjectId === project._id;
                  const totalTasks = project.tasks?.length || 0;
                  const totalSubmissions = project.submissions?.length || 0;

                  return (
                    <div
                      key={project._id}
                      className="border border-slate-200/90 rounded-2xl bg-white overflow-hidden transition-all shadow-2xs"
                    >
                      <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/50">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2.5">
                            <div className="h-9 w-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                                {project.clientName}
                              </h3>
                              <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                                <Briefcase className="h-3 w-3 text-slate-400" />
                                {project.projectName}
                              </span>
                            </div>
                          </div>

                          {project.description && (
                            <p className="text-xs text-slate-600 pt-1 line-clamp-2">
                              {project.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[11px] font-semibold text-slate-600 px-2.5 py-1 bg-white border border-slate-200 rounded-lg flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-purple-600" />
                            {project.monthYear || "Ongoing"}
                          </span>
                          <span className="text-[11px] font-semibold text-purple-700 px-2.5 py-1 bg-purple-50 border border-purple-200 rounded-lg flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {totalTasks} Assigned Tasks
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            {totalSubmissions} Deliverables Uploaded
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleExpand(project._id)}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <span>
                              {isExpanded
                                ? "Hide Details"
                                : "View Responsibilities & Uploads"}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-5 border-t border-slate-100 space-y-6">
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                              <Users className="h-4 w-4 text-purple-600" />
                              Assigned Responsibilities By Employee
                            </h4>

                            {!project.tasks || project.tasks.length === 0 ? (
                              <p className="text-xs text-slate-400 italic">
                                No tasks assigned yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {project.tasks.map((t) => (
                                  <div
                                    key={t._id}
                                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 space-y-2"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2.5">
                                        {t.assignee?.profilePhoto ? (
                                          <img
                                            src={t.assignee.profilePhoto}
                                            alt=""
                                            className="h-7 w-7 rounded-lg object-cover"
                                          />
                                        ) : (
                                          <div className="h-7 w-7 rounded-lg bg-purple-200 text-purple-800 text-[10px] font-bold flex items-center justify-center">
                                            {(t.assignee?.name || "E")
                                              .slice(0, 2)
                                              .toUpperCase()}
                                          </div>
                                        )}
                                        <div>
                                          <p className="text-xs font-bold text-slate-800">
                                            {t.assignee?.name || "Unassigned"}
                                          </p>
                                          <p className="text-[10px] text-slate-400">
                                            {t.assignee?.department ||
                                              t.assignee?.email}
                                          </p>
                                        </div>
                                      </div>
                                      <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                        {t.week || "Week"}
                                      </span>
                                    </div>

                                    <p className="text-xs text-slate-700 font-medium">
                                      {t.text}
                                    </p>

                                    {t.days && t.days.length > 0 && (
                                      <div className="flex flex-wrap gap-1 pt-1">
                                        {t.days.map((day) => (
                                          <span
                                            key={day}
                                            className="text-[9px] font-semibold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200"
                                          >
                                            {day}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="space-y-3 pt-3 border-t border-slate-100">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              Employee Task Submissions & Uploaded Deliverables
                            </h4>

                            {!project.submissions ||
                            project.submissions.length === 0 ? (
                              <p className="text-xs text-slate-400 italic">
                                No task submissions or screenshots uploaded by
                                team yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {project.submissions.map((sub) => (
                                  <div
                                    key={sub._id}
                                    className="p-3.5 rounded-xl border border-slate-100 bg-white shadow-2xs space-y-2.5 flex flex-col justify-between"
                                  >
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          {sub.employeeId?.profilePhoto ? (
                                            <img
                                              src={sub.employeeId.profilePhoto}
                                              alt=""
                                              className="h-6 w-6 rounded-md object-cover"
                                            />
                                          ) : (
                                            <div className="h-6 w-6 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-bold flex items-center justify-center">
                                              {(sub.employeeId?.name || "E")
                                                .slice(0, 2)
                                                .toUpperCase()}
                                            </div>
                                          )}
                                          <span className="text-xs font-bold text-slate-800 truncate">
                                            {sub.employeeId?.name || "Employee"}
                                          </span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
                                          <Clock className="h-3 w-3" />
                                          {new Date(
                                            sub.submittedAt,
                                          ).toLocaleDateString()}
                                        </span>
                                      </div>

                                      <p className="text-[11px] font-semibold text-purple-700 leading-tight">
                                        {sub.taskText}
                                      </p>

                                      {sub.comment && (
                                        <div className="p-2 rounded-lg bg-slate-50 text-[11px] text-slate-600 flex items-start gap-1.5">
                                          <MessageSquare className="h-3 w-3 text-slate-400 shrink-0 mt-0.5" />
                                          <span className="leading-snug">
                                            {sub.comment}
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {sub.screenshot && (
                                      <div className="pt-2">
                                        <a
                                          href={sub.screenshot}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="group relative block aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                                        >
                                          <img
                                            src={sub.screenshot}
                                            alt="Deliverable proof"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                          />
                                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1">
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            <span>Open Proof</span>
                                          </div>
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default HrDailyActiveClientReport;
