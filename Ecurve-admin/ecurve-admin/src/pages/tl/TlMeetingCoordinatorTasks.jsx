import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Loader2,
  Trash2,
  XCircle,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  deleteTrainerMeetingCoordinatorTask,
  getTrainerMeetingCoordinatorTasks,
  reviewMeetingCoordinatorTask,
} from "../../service/api/meetingCoordinator";

const getTaskList = (response) =>
  response?.tasks ||
  response?.meetingCoordinatorTasks ||
  response?.data?.tasks ||
  response?.data?.meetingCoordinatorTasks ||
  (Array.isArray(response?.data) ? response.data : []);

const getTaskId = (task) => task?._id || task?.id || task?.taskId || "";

const getStatus = (task) =>
  String(task?.reviewStatus || task?.status || "pending").toLowerCase();

const getCoordinator = (task) =>
  task?.meetingCoordinatorId ||
  task?.coordinatorId ||
  task?.meetingCoordinator ||
  task?.coordinator ||
  task?.assignedTo ||
  {};

const formatDate = (value) => {
  if (!value) return "—";
  const dateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = dateOnly
    ? new Date(
        Number(value.slice(0, 4)),
        Number(value.slice(5, 7)) - 1,
        Number(value.slice(8, 10)),
      )
    : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(dateOnly ? {} : { hour: "2-digit", minute: "2-digit" }),
  });
};

const getStatusStyle = (status) => {
  if (status === "approved") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "border-rose-200 bg-rose-50 text-rose-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const getTaskLinks = (task) => {
  const values = [
    ["Evidence", task.evidenceUrl],
    ["Attachment", task.attachmentUrl],
    ["Proof", task.proofUrl],
    ["Minutes", task.minutesUrl],
    ["Recording", task.recordingUrl],
    ["Meeting link", task.meetingLink],
    ["Document", task.documentUrl],
  ];

  return values.filter(([, url]) => typeof url === "string" && url.trim());
};

const TlMeetingCoordinatorTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [status, setStatus] = useState("pending");
  const [comments, setComments] = useState({});
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState("");
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    const fetchTasks = async () => {
      try {
        setLoading(true);
        const response = await getTrainerMeetingCoordinatorTasks({
          month,
          status,
        });
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load meeting coordinator tasks.",
          );
        }
        const list = getTaskList(response);
        if (!Array.isArray(list)) {
          throw new Error("The meeting coordinator tasks response was invalid.");
        }
        if (active) {
          setTasks(list);
          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setTasks([]);
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load meeting coordinator tasks.",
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
  }, [month, status]);

  const handleReview = async (task, nextStatus) => {
    const taskId = getTaskId(task);
    if (!taskId) {
      setErrorMessage("This task does not have a valid ID.");
      return;
    }

    try {
      setReviewingId(taskId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await reviewMeetingCoordinatorTask(
        taskId,
        nextStatus,
        comments[taskId] || "",
      );
      if (!response?.success) {
        throw new Error(response?.message || "Failed to review meeting task.");
      }

      setSuccessMessage(
        response.message ||
          `Meeting task ${nextStatus === "approved" ? "approved" : "rejected"}.`,
      );
      const refreshed = await getTrainerMeetingCoordinatorTasks({
        month,
        status,
      });
      if (!refreshed?.success) {
        throw new Error(
          refreshed?.message || "Task reviewed but failed to refresh the list.",
        );
      }
      setTasks(getTaskList(refreshed));
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to review meeting task.",
      );
    } finally {
      setReviewingId("");
    }
  };

  const handleDelete = async () => {
    const taskId = getTaskId(taskToDelete);
    if (!taskId) {
      setDeleteError("This task does not have a valid ID.");
      return;
    }

    try {
      setDeletingId(taskId);
      setDeleteError("");
      const response = await deleteTrainerMeetingCoordinatorTask(taskId);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to permanently delete meeting task.",
        );
      }

      setTasks((previous) =>
        previous.filter((task) => getTaskId(task) !== taskId),
      );
      setTaskToDelete(null);
      setSuccessMessage(
        response.message || "Meeting coordinator task deleted permanently.",
      );
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to permanently delete meeting task.",
      );
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Meeting Coordinator Tasks" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          {(errorMessage || successMessage) && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-2xl border p-4 text-xs font-semibold ${
                errorMessage
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {errorMessage ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {errorMessage || successMessage}
            </div>
          )}

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-7 sm:py-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <ClipboardCheck className="h-5 w-5 text-indigo-600" />
                  Task review queue
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Review meeting coordinator tasks. Approved tasks count toward
                  monthly approved task totals and success rate.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Month
                  </span>
                  <input
                    type="month"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Review status
                  </span>
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </label>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading meeting coordinator tasks...
              </div>
            ) : tasks.length === 0 ? (
              <p className="p-12 text-center text-sm text-slate-500">
                No meeting coordinator tasks found for this month and status.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((task, index) => {
                  const taskId = getTaskId(task);
                  const coordinator = getCoordinator(task);
                  const taskStatus = getStatus(task);
                  const links = getTaskLinks(task);
                  const title =
                    task.meetingTitle ||
                    task.title ||
                    task.taskName ||
                    task.subject ||
                    "Meeting task";
                  const date =
                    task.taskDate ||
                    task.meetingDate ||
                    task.scheduledAt ||
                    task.date ||
                    task.createdAt;

                  return (
                    <article
                      key={taskId || index}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900">
                            {title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {coordinator.name ||
                              coordinator.email ||
                              "Meeting coordinator"}
                            {coordinator.email && coordinator.name
                              ? ` · ${coordinator.email}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(taskStatus)}`}
                          >
                            {taskStatus}
                          </span>
                          {taskId && (
                            <button
                              type="button"
                              disabled={Boolean(deletingId)}
                              onClick={() => {
                                setDeleteError("");
                                setTaskToDelete(task);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(date)}
                        </span>
                        {(task.startTime || task.endTime) && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                            {[task.startTime, task.endTime]
                              .filter(Boolean)
                              .join(" – ")}
                          </span>
                        )}
                        {task.location && <span>Location: {task.location}</span>}
                      </div>

                      {(task.description || task.agenda || task.notes) && (
                        <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                          {task.description || task.agenda || task.notes}
                        </p>
                      )}

                      {task.screenshotUrl && (
                        <a
                          href={task.screenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-fit max-w-full"
                        >
                          <img
                            src={task.screenshotUrl}
                            alt={`Screenshot for ${title}`}
                            className="max-h-[28rem] max-w-full rounded-xl border border-slate-200 object-contain"
                          />
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                            View full screenshot
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </a>
                      )}

                      {links.length > 0 && (
                        <div className="flex flex-wrap gap-3">
                          {links.map(([label, url]) => (
                            <a
                              key={`${label}-${url}`}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                            >
                              {label}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          ))}
                        </div>
                      )}

                      {task.reviewComment && (
                        <p className="rounded-xl border border-slate-100 p-3 text-xs text-slate-600">
                          Review comment: {task.reviewComment}
                        </p>
                      )}

                      {taskStatus === "pending" && taskId && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                          <input
                            value={comments[taskId] || ""}
                            onChange={(event) =>
                              setComments((previous) => ({
                                ...previous,
                                [taskId]: event.target.value,
                              }))
                            }
                            placeholder="Optional review comment"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            disabled={reviewingId === taskId}
                            onClick={() => handleReview(task, "approved")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {reviewingId === taskId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === taskId}
                            onClick={() => handleReview(task, "rejected")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            {reviewingId === taskId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <XCircle className="h-4 w-4" />
                            )}
                            Reject
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        title="Permanently delete meeting task?"
        message={`"${taskToDelete?.title || "This task"}" will be permanently deleted, regardless of its review status. This action cannot be undone.`}
        confirmText="Delete task"
        isLoading={Boolean(deletingId)}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deletingId) {
            setTaskToDelete(null);
            setDeleteError("");
          }
        }}
      />
    </div>
  );
};

export default TlMeetingCoordinatorTasks;
