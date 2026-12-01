import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Calendar,
  Send,
  CheckCircle2,
  AlertCircle,
  FolderKanban,
  User,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  assignTask,
  getAllTasks,
  updateTaskStatus,
} from "../../service/api/task";
import { getAdminTrainers } from "../../service/api/trainer";
import { getAdminProjects } from "../../service/api/project";

const DailyProjectTasks = () => {
  const [tasksList, setTasksList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [trainersList, setTrainersList] = useState([]);

  const [loadingTasks, setLoadingTasks] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  const [formData, setFormData] = useState({
    projectName: "",
    trainerId: "",
    title: "",
    category: "Client Revision",
    priority: "High",
    dueDate: new Date().toISOString().split("T")[0],
    instructions: "",
  });

  const fetchInitialData = async () => {
    setLoadingTasks(true);
    try {
      const [tasksRes, trainersRes, projectsRes] = await Promise.all([
        getAllTasks(),
        getAdminTrainers(),
        getAdminProjects(),
      ]);

      if (tasksRes?.success && Array.isArray(tasksRes?.data)) {
        setTasksList(tasksRes.data);
      }

      if (trainersRes?.success && Array.isArray(trainersRes?.trainers)) {
        setTrainersList(trainersRes.trainers);
      }

      if (projectsRes?.success && Array.isArray(projectsRes?.projects)) {
        setProjectsList(projectsRes.projects);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleProjectSelect = (e) => {
    const selectedName = e.target.value;
    const project = projectsList.find((p) => p.projectName === selectedName);

    setFormData({
      ...formData,
      projectName: selectedName,
      trainerId: project?.trainerId?._id || project?.trainerId || "",
    });
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!formData.projectName || !formData.trainerId || !formData.title) return;

    setErrorMsg("");
    setSubmitLoading(true);

    try {
      const res = await assignTask({
        projectName: formData.projectName,
        trainerId: formData.trainerId,
        title: formData.title,
        category: formData.category,
        priority: formData.priority,
        dueDate: formData.dueDate,
        instructions: formData.instructions,
      });

      if (res?.success) {
        setSuccessToast(res.message || "Task assigned successfully to trainer");

        const updatedTasks = await getAllTasks();
        if (updatedTasks?.success && Array.isArray(updatedTasks?.data)) {
          setTasksList(updatedTasks.data);
        }

        setFormData({
          projectName: "",
          trainerId: "",
          title: "",
          category: "Client Revision",
          priority: "High",
          dueDate: new Date().toISOString().split("T")[0],
          instructions: "",
        });

        setTimeout(() => {
          setSuccessToast("");
        }, 3500);
      } else {
        setErrorMsg(res?.message || "Failed to assign task.");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Error occurred while assigning task.",
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    setUpdatingId(taskId);
    try {
      const res = await updateTaskStatus(taskId, newStatus);
      if (res?.success) {
        setTasksList((prev) =>
          prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
        );
      }
    } catch (err) {
      setErrorMsg("Failed to update task status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white flex relative">
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-200 text-emerald-700 px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/10 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-bold text-slate-800">Success</p>
            <p className="text-xs text-slate-500">{successToast}</p>
          </div>
        </div>
      )}

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Daily Project Updates & Task Assignment" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Assign Project Task
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Assign revisions, updates, or daily tasks to Trainer
                </p>
              </div>

              <form onSubmit={handleAssignTask} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Select Project
                  </label>
                  <select
                    required
                    value={formData.projectName}
                    onChange={handleProjectSelect}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                  >
                    <option value="">-- Choose Project --</option>
                    {projectsList.map((p) => (
                      <option key={p._id} value={p.projectName}>
                        {p.projectName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Assign to Trainer
                  </label>
                  <select
                    required
                    value={formData.trainerId}
                    onChange={(e) =>
                      setFormData({ ...formData, trainerId: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                  >
                    <option value="">-- Choose Trainer --</option>
                    {trainersList.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.department || t.designation})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Task / Change Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Implement client requested changes in payment flow"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                    >
                      <option value="Client Revision">Client Revision</option>
                      <option value="Bug Fix">Bug Fix</option>
                      <option value="UI Update">UI Update</option>
                      <option value="Architecture Change">
                        Architecture Change
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Priority
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) =>
                        setFormData({ ...formData, priority: e.target.value })
                      }
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Due Date
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="20-09-2026"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Instructions / Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Revise payment gateway controller and update invoice generation screen."
                    value={formData.instructions}
                    onChange={(e) =>
                      setFormData({ ...formData, instructions: e.target.value })
                    }
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitLoading}
                  className="w-full py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold rounded-xl shadow-md shadow-sky-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Assign Task to Trainer</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Assigned Tasks Log ({tasksList.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live tasks pipeline retrieved from database
                  </p>
                </div>

                <button
                  onClick={fetchInitialData}
                  className="p-2 text-slate-400 hover:text-sky-600 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              {loadingTasks ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                  <span className="text-xs">Fetching assigned tasks...</span>
                </div>
              ) : tasksList.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No tasks assigned yet.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {tasksList.map((t) => (
                    <div
                      key={t._id}
                      className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <FolderKanban className="h-4 w-4 text-sky-500 shrink-0" />
                          <span className="font-bold text-slate-900 text-xs">
                            {t.projectName}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            &bull; {t.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                              t.priority === "Critical"
                                ? "bg-rose-50 text-rose-600 border-rose-100"
                                : t.priority === "High"
                                  ? "bg-amber-50 text-amber-600 border-amber-100"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {t.priority}
                          </span>

                          <select
                            value={t.status}
                            disabled={updatingId === t._id}
                            onChange={(e) =>
                              handleStatusChange(t._id, e.target.value)
                            }
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border outline-none cursor-pointer ${
                              t.status === "Completed"
                                ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                : t.status === "In Progress"
                                  ? "bg-sky-100 text-sky-700 border-sky-200"
                                  : "bg-slate-200 text-slate-700 border-slate-300"
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <h5 className="font-bold text-slate-800 text-xs">
                          {t.title}
                        </h5>
                        <p className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100 mt-1">
                          {t.instructions}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            Trainer:{" "}
                            <strong className="text-slate-700">
                              {t.trainerId?.name || "Assigned"}
                            </strong>
                          </span>
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          <span>Due: {t.dueDate}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DailyProjectTasks;
