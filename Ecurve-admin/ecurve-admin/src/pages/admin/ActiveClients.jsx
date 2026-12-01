import { useState, useEffect, useRef } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  Trash2,
  CheckCircle2,
  Loader2,
  Building2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar,
  AlertCircle,
  ClipboardList,
  MoreVertical,
} from "lucide-react";
import { getAdminUsers } from "../../service/api/users";
import {
  getActiveClients,
  assignActiveClientProject,
  deleteActiveClientProject,
} from "../../service/api/activeClient";
import {
  getClientProjects,
  deleteClientProject,
} from "../../service/api/clientProject";
import { getAdminTrainers } from "../../service/api/trainer";

const formatDisplayDate = (value) => {
  if (!value) return "";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ActiveClients = () => {
  const [clients, setClients] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [projectList, setProjectList] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [modalImage, setModalImage] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [clientProjectToDelete, setClientProjectToDelete] = useState(null);
  const [clientProjectDeleteLoading, setClientProjectDeleteLoading] =
    useState(false);
  const [clientProjectDeleteError, setClientProjectDeleteError] = useState("");
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    deadline: "",
    cost: "",
    trainerId: "",
  });
  const [taskError, setTaskError] = useState("");
  const [trainerError, setTrainerError] = useState("");

  const [filterDate, setFilterDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const projectDropdownRef = useRef(null);
  const itemsPerPage = 4;

  const selectedProject = projectList.find(
    (project) => project._id === selectedProjectId,
  );

  const fetchInitialData = async () => {
    setFetching(true);
    try {
      const [usersRes, clientsRes, projectsRes] = await Promise.all([
        getAdminUsers(),
        getActiveClients(),
        getClientProjects(),
      ]);

      if (usersRes?.success && Array.isArray(usersRes?.users)) {
        setEmployees(usersRes.users);
      } else if (Array.isArray(usersRes)) {
        setEmployees(usersRes);
      }

      if (clientsRes?.success && Array.isArray(clientsRes?.data)) {
        setClients(clientsRes.data);
      } else if (Array.isArray(clientsRes)) {
        setClients(clientsRes);
      }

      if (projectsRes?.success && Array.isArray(projectsRes?.data)) {
        setProjectList(projectsRes.data);
      } else if (Array.isArray(projectsRes)) {
        setProjectList(projectsRes);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        projectDropdownRef.current &&
        !projectDropdownRef.current.contains(event.target)
      ) {
        setIsProjectDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;

    getAdminTrainers()
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res?.trainers)) {
          setTrainers(res.trainers);
        } else {
          setTrainerError(res?.message || "Unable to load trainers.");
        }
      })
      .catch((err) => {
        if (active) {
          setTrainerError(
            err.response?.data?.message || "Unable to load trainers.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAssignProject = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setTaskError("Please select a client project.");
      return;
    }

    setTaskError("");
    setLoading(true);
    try {
      const res = await assignActiveClientProject({
        clientProjectId: selectedProjectId,
        projectDescription: description,
        title: taskForm.title.trim(),
        taskDescription: taskForm.description.trim(),
        deadline: taskForm.deadline,
        cost: Number(taskForm.cost),
        trainerId: taskForm.trainerId,
      });

      if (res?.success === false) {
        setTaskError(res.message || "Failed to save project and assign task.");
        return;
      }

      setSuccessMsg(res?.message || "Project and trainer task saved successfully!");
      setSelectedProjectId("");
      setDescription("");
      setTaskForm({
        title: "",
        description: "",
        deadline: "",
        cost: "",
        trainerId: "",
      });
      setCurrentPage(1);

      try {
        const clientsRes = await getActiveClients();
        if (clientsRes?.success && Array.isArray(clientsRes?.data)) {
          setClients(clientsRes.data);
        } else if (Array.isArray(clientsRes)) {
          setClients(clientsRes);
        }
      } catch {
        setTaskError("Project and task were saved, but the project list could not be refreshed.");
      }

      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setTaskError(
        err.response?.data?.message ||
          "Unable to save the project and assign the task.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClient = async () => {
    if (!projectToDelete?._id || deleteLoading) return;

    setDeleteError("");
    setDeleteLoading(true);
    try {
      const response = await deleteActiveClientProject(projectToDelete._id);
      if (response?.success === false) {
        setDeleteError(response.message || "Unable to delete this project.");
        return;
      }

      setClients((prev) =>
        prev.filter((client) => client._id !== projectToDelete._id),
      );
      setProjectToDelete(null);
      setSuccessMsg(response?.message || "Project deleted successfully.");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || "Unable to delete this project.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteClientProject = async () => {
    if (!clientProjectToDelete?._id || clientProjectDeleteLoading) return;

    setClientProjectDeleteError("");
    setClientProjectDeleteLoading(true);
    try {
      const response = await deleteClientProject(clientProjectToDelete._id);
      if (response?.success === false) {
        setClientProjectDeleteError(
          response.message || "Unable to delete this client project.",
        );
        return;
      }

      setProjectList((previous) =>
        previous.filter((project) => project._id !== clientProjectToDelete._id),
      );
      if (selectedProjectId === clientProjectToDelete._id) {
        setSelectedProjectId("");
      }
      setClientProjectToDelete(null);
      setSuccessMsg(
        response?.message || "Client project deleted successfully.",
      );
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setClientProjectDeleteError(
        err.response?.data?.message ||
          "Unable to delete this client project.",
      );
    } finally {
      setClientProjectDeleteLoading(false);
    }
  };

  const getTaskTrainerName = (task) => {
    const assignedTrainer = task.trainerId || task.trainer;
    if (assignedTrainer && typeof assignedTrainer === "object") {
      return assignedTrainer.name || "Trainer";
    }

    const foundTrainer = trainers.find(
      (trainer) => trainer._id === assignedTrainer,
    );
    return foundTrainer?.name || "Trainer";
  };

  const getTaskStatusClass = (status) => {
    const normalizedStatus = String(status || "assigned").toLowerCase();
    if (["completed", "complete", "done"].includes(normalizedStatus)) {
      return "border-emerald-100 bg-emerald-50 text-emerald-700";
    }
    if (normalizedStatus.includes("progress")) {
      return "border-sky-100 bg-sky-50 text-sky-700";
    }
    return "border-amber-100 bg-amber-50 text-amber-700";
  };

  const getAssigneeName = (assignee) => {
    if (!assignee) return "Unassigned";
    if (typeof assignee === "object" && assignee.name) return assignee.name;
    const foundEmp = employees.find((emp) => emp._id === assignee);
    return foundEmp ? foundEmp.name : "Staff";
  };

  const processedClients = clients.map((client) => {
    const filteredSubmissions = filterDate
      ? (client.submissions || []).filter((sub) => {
          if (!sub.submittedAt) return false;
          const subDateOnly = new Date(sub.submittedAt)
            .toISOString()
            .split("T")[0];
          return subDateOnly === filterDate;
        })
      : client.submissions || [];

    return {
      ...client,
      filteredSubmissions,
    };
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentClients = processedClients.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );
  const totalPages = Math.ceil(processedClients.length / itemsPerPage) || 1;
  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Active Client Project & Task Management" />
        <main className="flex-1 p-6 sm:p-8 space-y-8 overflow-y-auto">
          {taskError && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{taskError}</span>
            </div>
          )}
          {trainerError && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{trainerError}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-base font-extrabold text-slate-900">
                Create Project & Assign Trainer Task
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Add project details and assign work to a trainer in one step.
              </p>
            </div>

            <form onSubmit={handleAssignProject} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Select Project
                </label>
                <div ref={projectDropdownRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={isProjectDropdownOpen}
                    onClick={() =>
                      setIsProjectDropdownOpen((isOpen) => !isOpen)
                    }
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                  >
                    <span
                      className={
                        selectedProject ? "text-slate-700" : "text-slate-400"
                      }
                    >
                      {selectedProject
                        ? `${selectedProject.clientName} - ${selectedProject.projectName}`
                        : "Select a client project"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isProjectDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isProjectDropdownOpen && (
                    <div
                      role="group"
                      aria-label="Client project options"
                      className="absolute z-30 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
                    >
                      {projectList.length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-slate-400">
                          No client projects available.
                        </p>
                      ) : (
                        projectList.map((item) => (
                          <div
                            key={item._id}
                            className={`flex items-center gap-2 rounded-lg px-2 py-1 ${
                              selectedProjectId === item._id
                                ? "bg-sky-50"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProjectId(item._id);
                                setTaskError("");
                                setIsProjectDropdownOpen(false);
                              }}
                              className="min-w-0 flex-1 cursor-pointer truncate px-1 py-2 text-left text-xs font-medium text-slate-700"
                            >
                              {item.clientName} - {item.projectName}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${item.projectName}`}
                              onClick={() => {
                                setClientProjectDeleteError("");
                                setClientProjectToDelete(item);
                                setIsProjectDropdownOpen(false);
                              }}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-rose-600 transition-colors hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Project Description
                </label>
                <input
                  type="text"
                  placeholder="Brief outline of deliverables"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500"
                />
              </div>

              <div className="space-y-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800">
                    Task to Assign to Trainer
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Project details and trainer task will be saved together.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Task Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={150}
                      value={taskForm.title}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, title: e.target.value })
                      }
                      placeholder="Build landing page"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Deadline (YYYY-MM-DD)
                    </label>
                    <input
                      type="date"
                      required
                      value={taskForm.deadline}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, deadline: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Task Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={2000}
                    value={taskForm.description}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, description: e.target.value })
                    }
                    placeholder="Describe the work to be completed"
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Cost
                    </label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={taskForm.cost}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, cost: e.target.value })
                      }
                      placeholder="2500"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Assign Trainer
                    </label>
                    <select
                      required
                      value={taskForm.trainerId}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, trainerId: e.target.value })
                      }
                      disabled={trainers.length === 0}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">Select a trainer</option>
                      {trainers.map((trainer) => (
                        <option key={trainer._id} value={trainer._id}>
                          {trainer.name}
                          {trainer.designation
                            ? ` (${trainer.designation})`
                            : ""}
                        </option>
                      ))}
                    </select>
                    {trainers.length === 0 && !trainerError && (
                      <p className="mt-1 text-[10px] text-slate-400">
                        No trainers available to assign.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading || trainers.length === 0}
                  className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-500/25 transition-all cursor-pointer flex items-center gap-2"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Project & Assign Task</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Active Client Projects
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Review trainer assignments and employee submissions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => {
                      setFilterDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700 cursor-pointer"
                  />
                </div>
                {filterDate && (
                  <button
                    onClick={() => {
                      setFilterDate("");
                      setCurrentPage(1);
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Clear Date
                  </button>
                )}
              </div>
            </div>

            {fetching ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
              </div>
            ) : clients.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No active client projects currently configured.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {currentClients.map((client) => (
                    <div
                      key={client._id}
                      className="relative flex flex-col justify-between space-y-5 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 px-5 pb-5 pt-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-100/40 sm:px-6 sm:pb-6"
                    >
                      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400" />
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-700">
                            <Building2 className="h-3 w-3" />
                            {client.clientName}
                          </span>
                          <details className="relative">
                            <summary
                              aria-label={`Project actions for ${client.projectName}`}
                              title="Project actions"
                              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </summary>
                            <div className="absolute right-0 top-full z-20 mt-2 min-w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError("");
                                  setProjectToDelete(client);
                                }}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete project
                              </button>
                            </div>
                          </details>
                        </div>

                        <h4 className="text-lg font-extrabold tracking-tight text-slate-900">
                          {client.projectName}
                        </h4>
                        {(client.projectDescription || client.description) && (
                          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                            {client.projectDescription || client.description}
                          </p>
                        )}
                        {(client.startDate || client.endDate) && (
                          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-500">
                            <Calendar className="h-3.5 w-3.5 text-sky-500" />
                            <span>
                              {client.startDate
                                ? formatDisplayDate(client.startDate)
                                : "Start date"}
                              {" - "}
                              {client.endDate
                                ? formatDisplayDate(client.endDate)
                                : "End date"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 border-t border-slate-200 pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-indigo-700">
                            <ClipboardList className="h-3.5 w-3.5" />
                            Assigned Work
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                            {client.assignedTasks?.length || 0}
                          </span>
                        </div>
                        {client.assignedTasks?.length > 0 ? (
                          <ul className="space-y-2.5">
                            {client.assignedTasks.map((task, index) => (
                              <li
                                key={task._id || index}
                                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-indigo-200"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-sm font-bold leading-5 text-slate-800">
                                    {task.title}
                                  </span>
                                  {task.cost != null && (
                                    <span className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700">
                                      ₹{Number(task.cost).toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </div>
                                {(task.taskDescription || task.description) && (
                                  <p className="whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                                    {task.taskDescription || task.description}
                                  </p>
                                )}
                                {task.dueDate && (
                                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                                    <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                                    Due {formatDisplayDate(task.dueDate)}
                                  </span>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                                  <span className="text-xs font-semibold text-slate-600">
                                    {getTaskTrainerName(task)}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getTaskStatusClass(task.status)}`}
                                  >
                                    {task.status || "Assigned"}
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-5 text-center">
                            <p className="text-xs font-semibold text-slate-500">
                              No work assigned yet
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              Assigned tasks will appear here.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 border-t border-slate-200 pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-700">
                            Employee Updates
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                            {client.filteredSubmissions?.length || 0}
                          </span>
                        </div>

                        {client.filteredSubmissions?.length > 0 ? (
                          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                            {client.filteredSubmissions.map((sub, sIdx) => {
                              const submissionDate = sub.submittedAt
                                ? new Date(sub.submittedAt).toLocaleDateString()
                                : "";
                              const submissionTime = sub.submittedAt
                                ? new Date(sub.submittedAt).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )
                                : "";

                              return (
                                <div
                                  key={sIdx}
                                  className="space-y-2 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-slate-900">
                                      {sub.employeeId?.name ||
                                        getAssigneeName(sub.employeeId)}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-500">
                                      {submissionDate}
                                      {submissionTime && ` · ${submissionTime}`}
                                    </span>
                                  </div>
                                  <p className="text-xs font-medium leading-5 text-slate-700">
                                    {sub.taskText}
                                  </p>
                                  {sub.comment && (
                                    <p className="border-l-2 border-emerald-200 pl-2 text-[11px] italic text-slate-500">
                                      "{sub.comment}"
                                    </p>
                                  )}
                                  {sub.screenshot && (
                                    <button
                                      onClick={() =>
                                        setModalImage(sub.screenshot)
                                      }
                                      className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer pt-1"
                                    >
                                      <Eye className="h-3 w-3" /> View
                                      Screenshot
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-2xl bg-slate-50 px-3 py-4 text-center text-xs italic text-slate-400">
                            {filterDate
                              ? "No submissions found for this date."
                              : "No submissions yet."}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      Showing page{" "}
                      <span className="font-bold text-slate-900">
                        {currentPage}
                      </span>{" "}
                      of{" "}
                      <span className="font-bold text-slate-900">
                        {totalPages}
                      </span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(prev - 1, 1))
                        }
                        disabled={currentPage === 1}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(prev + 1, totalPages),
                          )
                        }
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {modalImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-4 shadow-2xl flex flex-col items-center">
            <button
              onClick={() => setModalImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-sm font-bold text-slate-800 mb-3 self-start pl-2">
              Submission Screenshot
            </h3>
            <img
              src={modalImage}
              alt="Preview"
              className="max-h-[75vh] w-auto rounded-2xl object-contain border border-slate-100"
            />
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(projectToDelete)}
        title="Delete project?"
        message="Are you sure you want to delete this project?"
        confirmText="Yes, delete"
        isLoading={deleteLoading}
        error={deleteError}
        onConfirm={handleDeleteClient}
        onCancel={() => {
          setProjectToDelete(null);
          setDeleteError("");
        }}
      />
      <ConfirmModal
        isOpen={Boolean(clientProjectToDelete)}
        title="Delete client project?"
        message={`Are you sure you want to delete ${
          clientProjectToDelete?.clientName || "this client"
        } - ${clientProjectToDelete?.projectName || "this project"}?`}
        confirmText="Yes, delete"
        isLoading={clientProjectDeleteLoading}
        error={clientProjectDeleteError}
        onConfirm={handleDeleteClientProject}
        onCancel={() => {
          setClientProjectToDelete(null);
          setClientProjectDeleteError("");
        }}
      />
    </div>
  );
};

export default ActiveClients;
