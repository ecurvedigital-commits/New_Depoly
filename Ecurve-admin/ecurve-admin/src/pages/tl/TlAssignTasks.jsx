import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  UserRound,
  UserPlus,
} from "lucide-react";
import {
  createTrainerTask,
  getAssignedTasks,
  updateTaskStatus,
  getTrainerEmployees,
  assignTaskToEmployee,
} from "../../service/api/trainerService";

const TlAssignTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [assigningId, setAssigningId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "normal",
    employeeId: "",
  });

  useEffect(() => {
    let active = true;

    const fetchTasks = async () => {
      try {
        setLoading(true);
        const [taskResponse, employeeResponse] = await Promise.all([
          getAssignedTasks(),
          getTrainerEmployees(),
        ]);
        if (!taskResponse?.success) {
          throw new Error(taskResponse?.message || "Failed to load tasks.");
        }
        if (!employeeResponse?.success) {
          throw new Error(
            employeeResponse?.message || "Failed to load employees.",
          );
        }
        if (active) {
          setTasks(taskResponse.tasks || []);
          setEmployees(employeeResponse.employees || []);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load tasks and employees.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTasks();
    return () => {
      active = false;
    };
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setUpdatingId(taskId);
      const res = await updateTaskStatus(taskId, newStatus);
      if (res?.success) {
        setTasks((prev) =>
          prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
        );
      } else {
        setErrorMessage(res?.message || "Failed to update task status.");
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to update task status.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const getTaskEmployee = (task) =>
    task.employeeId || task.assignedEmployee || task.employee || task.assignedTo;

  const getTaskEmployeeId = (task) => {
    const assignedEmployee = getTaskEmployee(task);
    return typeof assignedEmployee === "string"
      ? assignedEmployee
      : assignedEmployee?._id || assignedEmployee?.id || "";
  };

  const getTaskEmployeeName = (task) => {
    const assignedEmployee = getTaskEmployee(task);
    if (typeof assignedEmployee === "object" && assignedEmployee?.name) {
      return assignedEmployee.name;
    }

    const employee = employees.find(
      (item) => item._id === getTaskEmployeeId(task),
    );
    return employee?.name || employee?.email || "Unassigned";
  };

  const handleAssignEmployee = async (task) => {
    const employeeId = selectedEmployeeIds[task._id] || getTaskEmployeeId(task);
    if (!employeeId) {
      setErrorMessage("Select an employee before assigning the task.");
      return;
    }

    try {
      setErrorMessage("");
      setSuccessMessage("");
      setAssigningId(task._id);
      const res = await assignTaskToEmployee(task._id, employeeId);
      if (!res?.success) {
        setErrorMessage(res?.message || "Failed to assign task.");
        return;
      }

      const employee = employees.find((item) => item._id === employeeId);
      setTasks((prev) =>
        prev.map((item) =>
          item._id === task._id
            ? {
                ...item,
                ...(res.task || {}),
                employeeId: res.task?.employeeId || employee || employeeId,
              }
            : item,
        ),
      );
      setSuccessMessage(res.message || "Task assigned to employee.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to assign task.",
      );
    } finally {
      setAssigningId(null);
    }
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    const payload = {
      title: newTask.title.trim(),
      description: newTask.description.trim(),
      priority: newTask.priority,
      employeeId: newTask.employeeId,
    };

    if (!payload.title || !payload.employeeId) {
      setErrorMessage("Task title and employee are required.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setCreatingTask(true);
    try {
      const response = await createTrainerTask(payload);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to create and assign task.");
      }

      const createdTask =
        response.task || response.data?.task || response.data;
      if (createdTask?._id || createdTask?.id) {
        setTasks((previous) => [createdTask, ...previous]);
      } else {
        const refreshedTasks = await getAssignedTasks();
        if (!refreshedTasks?.success) {
          setErrorMessage(
            "Task was created, but the task list could not be refreshed.",
          );
        } else {
          setTasks(refreshedTasks.tasks || []);
        }
      }

      setNewTask({
        title: "",
        description: "",
        priority: "normal",
        employeeId: "",
      });
      setSuccessMessage(response.message || "Task created and assigned.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to create and assign task.",
      );
    } finally {
      setCreatingTask(false);
    }
  };

  const getPriorityStyle = (priority = "normal") => {
    switch (priority.toLowerCase()) {
      case "high":
      case "urgent":
        return "bg-rose-50 text-rose-600 border-rose-100";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="trainer" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Task Assignment" role="trainer" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-600" />
              Assign Your Tasks to Employees
            </h3>

            <form
              onSubmit={handleCreateTask}
              className="mb-6 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 sm:grid-cols-2"
            >
              <h4 className="text-xs font-bold text-slate-800 sm:col-span-2">
                Create and assign a new task
              </h4>
              <input
                type="text"
                required
                value={newTask.title}
                onChange={(event) =>
                  setNewTask({ ...newTask, title: event.target.value })
                }
                placeholder="Task title"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
              />
              <select
                required
                value={newTask.employeeId}
                onChange={(event) =>
                  setNewTask({ ...newTask, employeeId: event.target.value })
                }
                disabled={employees.length === 0}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee._id} value={employee._id}>
                    {employee.name}
                    {employee.designation ? ` (${employee.designation})` : ""}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={newTask.description}
                onChange={(event) =>
                  setNewTask({ ...newTask, description: event.target.value })
                }
                placeholder="Task description (optional)"
                className="resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
              />
              <div className="flex gap-2">
                <select
                  value={newTask.priority}
                  onChange={(event) =>
                    setNewTask({ ...newTask, priority: event.target.value })
                  }
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
                >
                  <option value="normal">Normal priority</option>
                  <option value="high">High priority</option>
                  <option value="urgent">Urgent priority</option>
                </select>
                <button
                  type="submit"
                  disabled={creatingTask || employees.length === 0}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingTask ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" />
                  )}
                  Create & assign
                </button>
              </div>
            </form>

            {loading ? (
              <div className="py-16 flex justify-center items-center gap-2 text-slate-400 text-xs">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                <span>Loading assigned tasks...</span>
              </div>
            ) : tasks.length === 0 ? (
              <p className="text-center text-slate-400 text-xs py-8">
                No tasks assigned to you.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {tasks.map((task) => (
                  <div
                    key={task._id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-800 text-sm">
                          {task.title}
                        </span>
                        <span
                          className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-md border ${getPriorityStyle(
                            task.priority,
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </div>
                      <p className="text-slate-500">{task.description}</p>
                      <p className="text-[10px] text-slate-400">
                        Assigned by: {task.assignedBy?.name || "Super Admin"}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-600">
                        Assigned to: {getTaskEmployeeName(task)}
                      </p>
                    </div>

                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-72">
                      <div className="flex items-center gap-2">
                        <UserRound className="h-4 w-4 shrink-0 text-slate-400" />
                        <select
                          aria-label={`Select employee for ${task.title}`}
                          value={
                            selectedEmployeeIds[task._id] ??
                            getTaskEmployeeId(task)
                          }
                          onChange={(event) => {
                            setErrorMessage("");
                            setSuccessMessage("");
                            setSelectedEmployeeIds((previous) => ({
                              ...previous,
                              [task._id]: event.target.value,
                            }));
                          }}
                          disabled={employees.length === 0}
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <option value="">Select employee</option>
                          {employees.map((employee) => (
                            <option key={employee._id} value={employee._id}>
                              {employee.name}
                              {employee.designation
                                ? ` (${employee.designation})`
                                : ""}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={
                            employees.length === 0 ||
                            !(selectedEmployeeIds[task._id] ??
                              getTaskEmployeeId(task)) ||
                            assigningId === task._id
                          }
                          onClick={() => handleAssignEmployee(task)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {assigningId === task._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="h-3.5 w-3.5" />
                          )}
                          Assign
                        </button>
                      </div>

                      <div className="flex items-center gap-2 sm:justify-end">
                        <span className="mr-auto text-[10px] text-slate-400 sm:mr-1">
                          Status
                        </span>
                        {["pending", "in-progress", "completed"].map((st) => (
                          <button
                            key={st}
                            disabled={updatingId === task._id}
                            onClick={() => handleStatusChange(task._id, st)}
                            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase transition cursor-pointer border disabled:cursor-not-allowed disabled:opacity-60 ${
                              task.status === st
                                ? st === "completed"
                                  ? "bg-emerald-600 text-white border-emerald-600"
                                  : st === "in-progress"
                                    ? "bg-amber-500 text-white border-amber-500"
                                    : "bg-slate-800 text-white border-slate-800"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {updatingId === task._id && task.status === st ? (
                              <Loader2 className="h-3 w-3 animate-spin inline mr-1" />
                            ) : null}
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default TlAssignTasks;
