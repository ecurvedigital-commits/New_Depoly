import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
  getAllEmployeeTasks,
  updateTaskStatus,
} from "../service/api/employeeTaskApi";
import {
  Loader2,
  User,
  ImageIcon,
  X,
  FolderKanban,
  FileText,
} from "lucide-react";

const DailyTasks = () => {
  const [tasksList, setTasksList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [modalImage, setModalImage] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const tasksPerPage = 5;

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await getAllEmployeeTasks();
      if (response?.tasks) {
        setTasksList(response.tasks);
      }
    } catch (err) {
      console.error("Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleUpdateStatus = async (taskId, newStatus) => {
    try {
      // .toLowerCase() hata diya kyunki backend exact match dhund raha hai
      await updateTaskStatus(taskId, newStatus);
      fetchTasks();
    } catch (err) {
      console.error("Error updating status:", err);
      alert("Failed to update status");
    }
  };

  const filteredTasks = tasksList.filter((task) => {
    const taskDate = new Date(task.createdAt).toISOString().split("T")[0];
    return taskDate === selectedDate;
  });

  const indexOfLastTask = currentPage * tasksPerPage;
  const indexOfFirstTask = indexOfLastTask - tasksPerPage;
  const currentTasks = filteredTasks.slice(indexOfFirstTask, indexOfLastTask);
  const totalPages = Math.ceil(filteredTasks.length / tasksPerPage);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {modalImage && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-4xl w-full max-h-[90vh] bg-white p-2 rounded-2xl shadow-2xl flex items-center justify-center">
            <button
              className="absolute -top-4 -right-4 bg-rose-500 text-white p-2 rounded-full hover:bg-rose-600 shadow-lg"
              onClick={() => setModalImage(null)}
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={modalImage}
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      <Sidebar />
      <div className="flex-1 flex flex-col overflow-y-auto">
        <Topbar title="Daily Tasks Management" />

        <main className="p-8">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">
                Tasks for {selectedDate}
              </h3>
              <input
                type="date"
                max={new Date().toISOString().split("T")[0]}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 bg-slate-100 rounded-xl text-sm font-bold border-none outline-none cursor-pointer"
              />
            </div>

            {loading ? (
              <div className="py-20 text-center">
                <Loader2 className="animate-spin inline text-sky-500" />
              </div>
            ) : (
              <div className="space-y-4">
                {currentTasks.length > 0 ? (
                  currentTasks.map((task) => (
                    <div
                      key={task._id}
                      className="p-5 border border-slate-100 rounded-2xl bg-white shadow-sm hover:shadow-md transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 text-sky-600 font-bold text-xs mb-1">
                            <FolderKanban className="h-4 w-4" />
                            {task.projectName || "No Project"}
                          </div>
                          <h4 className="font-bold text-lg text-slate-900">
                            {task.title}
                          </h4>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                            task.status === "Pending"
                              ? "bg-amber-100 text-amber-700"
                              : task.status === "Completed"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {task.status}
                        </span>
                      </div>

                      <div className="mt-3 flex items-start gap-2 text-slate-600 text-sm bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <FileText className="h-4 w-4 mt-0.5 shrink-0" />
                        <p className="whitespace-pre-line">
                          {task.description || "No description provided."}
                        </p>
                      </div>

                      <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                            <User className="h-4 w-4" /> Assigned by:{" "}
                            {task.assignedBy?.name || "System"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {task.imageUrl && (
                            <button
                              onClick={() => setModalImage(task.imageUrl)}
                              className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600"
                            >
                              <ImageIcon className="h-5 w-5" />
                            </button>
                          )}

                          {/* Dropdown for Status Update */}
                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleUpdateStatus(task._id, e.target.value)
                            }
                            className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer hover:bg-slate-200 transition-colors"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Completed">Completed</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-10 text-slate-400 text-sm">
                    No tasks found for this date.
                  </p>
                )}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === i + 1 ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DailyTasks;
