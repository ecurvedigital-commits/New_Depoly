import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Users2,
  FolderGit2,
  CheckSquare,
  Square,
  Send,
  Loader2,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import {
  getTrainerEmployees,
  getAssignedProjects,
  assignProjectToEmployees,
} from "../../service/api/trainerService";

const TlAllocations = () => {
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projRes, empRes] = await Promise.all([
        getAssignedProjects(),
        getTrainerEmployees(),
      ]);

      if (projRes?.success && Array.isArray(projRes.projects)) {
        setProjects(projRes.projects);
        if (projRes.projects.length > 0 && !selectedProjectId) {
          setSelectedProjectId(projRes.projects[0]._id);
        }
      }

      if (empRes?.success && Array.isArray(empRes.employees)) {
        setEmployees(empRes.employees);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedProjectId && projects.length > 0) {
      const currentProj = projects.find((p) => p._id === selectedProjectId);
      if (currentProj?.assignedEmployees) {
        const assignedIds = currentProj.assignedEmployees.map((e) => e._id);
        setSelectedEmployeeIds(assignedIds);
      } else {
        setSelectedEmployeeIds([]);
      }
    }
  }, [selectedProjectId, projects]);

  const handleToggleEmployee = (empId) => {
    setSelectedEmployeeIds((prev) =>
      prev.includes(empId)
        ? prev.filter((id) => id !== empId)
        : [...prev, empId],
    );
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      alert("Please select a project.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await assignProjectToEmployees(
        selectedProjectId,
        selectedEmployeeIds,
      );

      if (res?.success) {
        setSuccessMsg(res.message || "Project allocated successfully!");
        setProjects((prev) =>
          prev.map((p) => (p._id === selectedProjectId ? res.project : p)),
        );
        setTimeout(() => setSuccessMsg(""), 3500);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="trainer" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Employee Project Allocation" role="trainer" />

        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-2xl flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="py-24 flex justify-center items-center gap-2 text-slate-400 text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              <span>Loading allocations data...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Form to Assign Employees */}
              <div className="lg:col-span-1 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-emerald-600" />
                  Assign Team Members
                </h3>

                <form
                  onSubmit={handleAssignSubmit}
                  className="space-y-4 text-xs"
                >
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Select Project
                    </label>
                    <select
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-500 font-semibold"
                    >
                      {projects.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.projectName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-bold text-slate-700">
                        Select Developers ({selectedEmployeeIds.length}{" "}
                        Selected)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEmployeeIds(
                            selectedEmployeeIds.length === employees.length
                              ? []
                              : employees.map((e) => e._id),
                          )
                        }
                        className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold"
                      >
                        {selectedEmployeeIds.length === employees.length
                          ? "Deselect All"
                          : "Select All"}
                      </button>
                    </div>

                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {employees.map((emp) => {
                        const isChecked = selectedEmployeeIds.includes(emp._id);
                        return (
                          <div
                            key={emp._id}
                            onClick={() => handleToggleEmployee(emp._id)}
                            className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                              isChecked
                                ? "bg-emerald-50/50 border-emerald-200"
                                : "bg-slate-50 border-slate-100 hover:bg-slate-100/50"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              {emp.profilePhoto ? (
                                <img
                                  src={emp.profilePhoto}
                                  alt={emp.name}
                                  className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
                                  {emp.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-800 text-xs">
                                  {emp.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {emp.designation}
                                </p>
                              </div>
                            </div>

                            {isChecked ? (
                              <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-300 shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer transition disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Save Project Allocations</span>
                  </button>
                </form>
              </div>

              {/* Right Column: Project Allocations Overview */}
              <div className="lg:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users2 className="h-4 w-4 text-emerald-600" />
                  Active Project Allocations Mapping
                </h3>

                {projects.length === 0 ? (
                  <p className="text-center text-slate-400 text-xs py-8">
                    No assigned projects found.
                  </p>
                ) : (
                  <div className="space-y-4 text-xs">
                    {projects.map((proj) => (
                      <div
                        key={proj._id}
                        className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm">
                              {proj.projectName}
                            </h4>
                            <p className="text-slate-500 text-[11px] line-clamp-1">
                              {proj.description}
                            </p>
                          </div>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium shrink-0">
                            <Calendar className="h-3 w-3" />
                            {proj.deadline}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-200/60">
                          <p className="text-[10px] font-bold uppercase text-slate-400 mb-2">
                            Assigned Developers (
                            {proj.assignedEmployees?.length || 0})
                          </p>

                          {!proj.assignedEmployees ||
                          proj.assignedEmployees.length === 0 ? (
                            <p className="text-slate-400 italic text-[11px]">
                              No developers assigned yet. Select project on left
                              to assign.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {proj.assignedEmployees.map((emp) => (
                                <div
                                  key={emp._id}
                                  className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs"
                                >
                                  {emp.profilePhoto ? (
                                    <img
                                      src={emp.profilePhoto}
                                      alt={emp.name}
                                      className="h-5 w-5 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold flex items-center justify-center">
                                      {emp.name.slice(0, 1)}
                                    </div>
                                  )}
                                  <span className="font-bold text-slate-700 text-xs">
                                    {emp.name}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    ({emp.designation})
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TlAllocations;
