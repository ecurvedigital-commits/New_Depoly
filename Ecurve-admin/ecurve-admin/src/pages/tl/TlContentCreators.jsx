import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserRound,
  Video,
  X,
  XCircle,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  createContentCreatorTask,
  deleteContentCreatorTask,
  getContentCreatorTasks,
  getPendingContentCreatorVideos,
  getTrainerContentCreators,
  reviewContentCreatorVideo,
  updateContentCreatorContract,
  updateContentCreatorTask,
} from "../../service/api/contentCreator";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const getCreatorId = (creator) => creator?._id || creator?.id || "";
const getSubmissionId = (video) => video?.submissionId || video?._id || "";

const TlContentCreators = () => {
  const [creators, setCreators] = useState([]);
  const [selectedCreatorId, setSelectedCreatorId] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);
  const [contractForm, setContractForm] = useState({
    monthlyVideoTarget: "",
    monthlySalary: "",
  });
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({
    topic: "",
    description: "",
    taskDate: "",
  });
  const [editingTaskId, setEditingTaskId] = useState("");
  const [videos, setVideos] = useState([]);
  const [videoComments, setVideoComments] = useState({});
  const [activeTab, setActiveTab] = useState("tasks");
  const [loadingCreators, setLoadingCreators] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [savingContract, setSavingContract] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState("");
  const [reviewingVideoId, setReviewingVideoId] = useState("");
  const [deleteTask, setDeleteTask] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const selectedCreator = creators.find(
    (creator) => getCreatorId(creator) === selectedCreatorId,
  );

  useEffect(() => {
    let active = true;

    const fetchCreators = async () => {
      try {
        const response = await getTrainerContentCreators();
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load content creators.",
          );
        }

        const creatorList = Array.isArray(response.creators)
          ? response.creators
          : [];
        if (active) {
          setCreators(creatorList);
          setSelectedCreatorId(getCreatorId(creatorList[0]));
          setContractForm({
            monthlyVideoTarget:
              creatorList[0]?.monthlyVideoTarget ??
              creatorList[0]?.contract?.monthlyVideoTarget ??
              "",
            monthlySalary:
              creatorList[0]?.monthlySalary ??
              creatorList[0]?.contract?.monthlySalary ??
              "",
          });
          if (creatorList.length === 0) setLoadingTasks(false);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load content creators.",
          );
          setLoadingTasks(false);
        }
      } finally {
        if (active) setLoadingCreators(false);
      }
    };

    fetchCreators();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCreatorId) return undefined;

    let active = true;
    const fetchTasks = async () => {
      try {
        const response = await getContentCreatorTasks(
          selectedCreatorId,
          month,
        );
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load creator tasks.");
        }
        if (active) setTasks(response.tasks || []);
      } catch (error) {
        if (active) {
          setTasks([]);
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load creator tasks.",
          );
        }
      } finally {
        if (active) setLoadingTasks(false);
      }
    };

    fetchTasks();
    return () => {
      active = false;
    };
  }, [selectedCreatorId, month]);

  useEffect(() => {
    let active = true;

    const fetchPendingVideos = async () => {
      try {
        const response = await getPendingContentCreatorVideos();
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load pending creator videos.",
          );
        }
        if (active) setVideos(response.videos || []);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load pending creator videos.",
          );
        }
      } finally {
        if (active) setLoadingVideos(false);
      }
    };

    fetchPendingVideos();
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const reloadTasks = async (creatorId = selectedCreatorId, selectedMonth = month) => {
    if (!creatorId) return;
    try {
      setLoadingTasks(true);
      const response = await getContentCreatorTasks(creatorId, selectedMonth);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to load creator tasks.");
      }
      setTasks(response.tasks || []);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load creator tasks.",
      );
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleCreatorChange = (event) => {
    const creatorId = event.target.value;
    const creator = creators.find((item) => getCreatorId(item) === creatorId);
    setSelectedCreatorId(creatorId);
    setContractForm({
      monthlyVideoTarget:
        creator?.monthlyVideoTarget ??
        creator?.contract?.monthlyVideoTarget ??
        "",
      monthlySalary:
        creator?.monthlySalary ?? creator?.contract?.monthlySalary ?? "",
    });
    setTasks([]);
    setLoadingTasks(Boolean(creatorId));
    setEditingTaskId("");
    setTaskForm({ topic: "", description: "", taskDate: "" });
    setErrorMessage("");
  };

  const handleMonthChange = (event) => {
    setMonth(event.target.value);
    setTasks([]);
    setLoadingTasks(Boolean(selectedCreatorId));
    setErrorMessage("");
  };

  const handleContractSubmit = async (event) => {
    event.preventDefault();
    if (!selectedCreatorId) return;

    try {
      setSavingContract(true);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateContentCreatorContract(
        selectedCreatorId,
        Number(contractForm.monthlyVideoTarget),
        Number(contractForm.monthlySalary),
      );
      if (!response?.success) {
        setErrorMessage(response?.message || "Failed to update creator contract.");
        return;
      }

      const returnedCreator =
        response.creator || response.contentCreator || response.data?.creator;
      setCreators((previous) =>
        previous.map((creator) =>
          getCreatorId(creator) === selectedCreatorId
            ? {
                ...creator,
                ...(returnedCreator || {}),
                monthlyVideoTarget: Number(contractForm.monthlyVideoTarget),
                monthlySalary: Number(contractForm.monthlySalary),
              }
            : creator,
        ),
      );
      setSuccessMessage(response.message || "Creator contract updated.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to update creator contract.",
      );
    } finally {
      setSavingContract(false);
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    if (!selectedCreatorId) return;

    const payload = {
      topic: taskForm.topic.trim(),
      description: taskForm.description.trim(),
      taskDate: taskForm.taskDate,
    };

    try {
      setSavingTask(true);
      setErrorMessage("");
      setSuccessMessage("");
      const response = editingTaskId
        ? await updateContentCreatorTask(editingTaskId, payload)
        : await createContentCreatorTask({
            creatorId: selectedCreatorId,
            ...payload,
          });
      if (!response?.success) {
        setErrorMessage(response?.message || "Failed to save creator task.");
        return;
      }

      setTaskForm({ topic: "", description: "", taskDate: "" });
      setEditingTaskId("");
      setSuccessMessage(
        response.message ||
          (editingTaskId ? "Creator task updated." : "Creator task assigned."),
      );
      const taskMonth = payload.taskDate.slice(0, 7);
      if (taskMonth !== month) {
        setTasks([]);
        setLoadingTasks(true);
        setMonth(taskMonth);
      } else {
        await reloadTasks();
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to save creator task.",
      );
    } finally {
      setSavingTask(false);
    }
  };

  const startEditingTask = (task) => {
    setEditingTaskId(task._id || task.id);
    setTaskForm({
      topic: task.topic || "",
      description: task.description || "",
      taskDate: task.taskDate ? String(task.taskDate).slice(0, 10) : "",
    });
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleDeleteTask = async () => {
    if (!deleteTask) return;
    const taskId = deleteTask._id || deleteTask.id;

    try {
      setDeletingTaskId(taskId);
      setErrorMessage("");
      const response = await deleteContentCreatorTask(taskId);
      if (!response?.success) {
        setErrorMessage(
          response?.message || "Failed to delete creator task.",
        );
        return;
      }
      setTasks((previous) =>
        previous.filter((task) => (task._id || task.id) !== taskId),
      );
      if (editingTaskId === taskId) {
        setEditingTaskId("");
        setTaskForm({ topic: "", description: "", taskDate: "" });
      }
      setDeleteTask(null);
      setSuccessMessage(response.message || "Creator task deleted.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          (error.response?.status === 409
            ? "This task has a video submission and cannot be deleted."
            : "Failed to delete creator task."),
      );
      setDeleteTask(null);
    } finally {
      setDeletingTaskId("");
    }
  };

  const handleReviewVideo = async (video, status) => {
    const submissionId = getSubmissionId(video);
    if (!submissionId) return;

    try {
      setReviewingVideoId(submissionId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await reviewContentCreatorVideo(
        submissionId,
        status,
        videoComments[submissionId] || "",
      );
      if (!response?.success) {
        setErrorMessage(response?.message || "Failed to review creator video.");
        return;
      }

      setVideos((previous) =>
        previous.filter((item) => getSubmissionId(item) !== submissionId),
      );
      setSuccessMessage(
        response.message ||
          `Video ${status === "approved" ? "approved" : "rejected"}.`,
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to review creator video.",
      );
    } finally {
      setReviewingVideoId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Content Creator Hub" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          {(errorMessage || successMessage) && (
            <div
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

          <section className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Manage content creators
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Maintain creator contracts, assign topics, and review submitted
                videos.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Creator
                </span>
                <select
                  value={selectedCreatorId}
                  onChange={handleCreatorChange}
                  disabled={loadingCreators || creators.length === 0}
                  className="min-w-52 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creators.length === 0 && (
                    <option value="">
                      {loadingCreators ? "Loading creators..." : "No creators"}
                    </option>
                  )}
                  {creators.map((creator) => (
                    <option
                      key={getCreatorId(creator)}
                      value={getCreatorId(creator)}
                    >
                      {creator.name} · {creator.id || getCreatorId(creator)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Task month
                </span>
                <input
                  type="month"
                  value={month}
                  onChange={handleMonthChange}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
                />
              </label>
            </div>
          </section>

          <div className="flex gap-2 border-b border-slate-200">
            {[
              { id: "tasks", label: "Contract & Tasks" },
              { id: "videos", label: `Video Reviews (${videos.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className={`border-b-2 px-4 py-3 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? "border-emerald-600 text-emerald-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "tasks" ? (
            <>
              {selectedCreator ? (
                <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <UserRound className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {selectedCreator.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {selectedCreator.email} ·{" "}
                        {selectedCreator.id || selectedCreatorId}
                      </p>
                    </div>
                  </div>
                  <form
                    onSubmit={handleContractSubmit}
                    className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                  >
                    <label className="space-y-1.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Monthly video target
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={contractForm.monthlyVideoTarget}
                        onChange={(event) =>
                          setContractForm((previous) => ({
                            ...previous,
                            monthlyVideoTarget: event.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Monthly salary (₹)
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={contractForm.monthlySalary}
                        onChange={(event) =>
                          setContractForm((previous) => ({
                            ...previous,
                            monthlySalary: event.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingContract}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingContract ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Save contract
                    </button>
                  </form>
                </section>
              ) : (
                !loadingCreators && (
                  <div className="rounded-3xl border border-slate-100 bg-white py-12 text-center text-xs text-slate-500">
                    Create a content creator account first to assign tasks.
                  </div>
                )
              )}

              {selectedCreatorId && (
                <div className="grid gap-6 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
                  <section className="h-fit rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {editingTaskId ? "Edit topic task" : "Assign a topic"}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Set the creator task and due date.
                        </p>
                      </div>
                      {editingTaskId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTaskId("");
                            setTaskForm({
                              topic: "",
                              description: "",
                              taskDate: "",
                            });
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          aria-label="Cancel editing task"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <form onSubmit={handleTaskSubmit} className="space-y-3">
                      <label className="block space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Topic
                        </span>
                        <input
                          value={taskForm.topic}
                          onChange={(event) =>
                            setTaskForm((previous) => ({
                              ...previous,
                              topic: event.target.value,
                            }))
                          }
                          required
                          placeholder="Product introduction"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Description
                        </span>
                        <textarea
                          rows={3}
                          value={taskForm.description}
                          onChange={(event) =>
                            setTaskForm((previous) => ({
                              ...previous,
                              description: event.target.value,
                            }))
                          }
                          required
                          placeholder="Describe the requested video"
                          className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Task date
                        </span>
                        <input
                          type="date"
                          value={taskForm.taskDate}
                          onChange={(event) =>
                            setTaskForm((previous) => ({
                              ...previous,
                              taskDate: event.target.value,
                            }))
                          }
                          required
                          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={savingTask}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingTask ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : editingTaskId ? (
                          <Save className="h-4 w-4" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        {editingTaskId ? "Save changes" : "Assign topic"}
                      </button>
                    </form>
                  </section>

                  <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Assigned topics
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Tasks for {month}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                        {tasks.length}
                      </span>
                    </div>
                    {loadingTasks ? (
                      <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                        Loading tasks...
                      </div>
                    ) : tasks.length === 0 ? (
                      <p className="py-10 text-center text-xs text-slate-400">
                        No topics assigned for this month.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {tasks.map((task) => {
                          const taskId = task._id || task.id;
                          return (
                            <article
                              key={taskId}
                              className="rounded-2xl border border-slate-100 p-4"
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="space-y-1.5">
                                  <h4 className="text-sm font-bold text-slate-800">
                                    {task.topic}
                                  </h4>
                                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-500">
                                    {task.description}
                                  </p>
                                  <p className="flex items-center gap-1 text-[10px] text-slate-400">
                                    <CalendarDays className="h-3 w-3" />
                                    {formatDate(task.taskDate)}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => startEditingTask(task)}
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-sky-50 hover:text-sky-700"
                                    aria-label="Edit task"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTask(task)}
                                    disabled={deletingTaskId === taskId}
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                                    aria-label="Delete task"
                                  >
                                    {deletingTaskId === taskId ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          ) : (
            <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Video className="h-4 w-4 text-emerald-600" />
                    Pending video reviews
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Approved videos count toward the month they are approved.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                  {videos.length} pending
                </span>
              </div>

              {loadingVideos ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  Loading videos...
                </div>
              ) : videos.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No videos are waiting for review.
                </p>
              ) : (
                <div className="space-y-4">
                  {videos.map((video) => {
                    const submissionId = getSubmissionId(video);
                    const videoUrl =
                      video.videoUrl ||
                      (typeof video.video === "string"
                        ? video.video
                        : video.video?.url) ||
                      video.url;
                    return (
                      <article
                        key={submissionId}
                        className="rounded-2xl border border-slate-100 p-4 sm:p-5"
                      >
                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                          <div className="space-y-2">
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">
                                {video.topic ||
                                  video.task?.topic ||
                                  video.taskTopic ||
                                  "Creator video"}
                              </h4>
                              <p className="mt-1 text-xs text-slate-500">
                                Creator:{" "}
                                <strong className="text-slate-700">
                                  {video.creator?.name ||
                                    video.contentCreatorId?.name ||
                                    video.creatorName ||
                                    "Content creator"}
                                </strong>
                              </p>
                            </div>
                            {(video.description || video.task?.description) && (
                              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                {video.description || video.task?.description}
                              </p>
                            )}
                            <p className="flex items-center gap-1 text-[10px] text-slate-400">
                              <Clock3 className="h-3 w-3" />
                              Submitted {formatDate(video.submittedAt)}
                            </p>
                            {videoUrl && (
                              <a
                                href={videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                              >
                                Watch submitted video
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label
                              htmlFor={`video-comment-${submissionId}`}
                              className="block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                            >
                              Review comment (optional)
                            </label>
                            <textarea
                              id={`video-comment-${submissionId}`}
                              rows={2}
                              value={videoComments[submissionId] || ""}
                              onChange={(event) =>
                                setVideoComments((previous) => ({
                                  ...previous,
                                  [submissionId]: event.target.value,
                                }))
                              }
                              placeholder="Add feedback for the creator"
                              className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={reviewingVideoId === submissionId}
                                onClick={() =>
                                  handleReviewVideo(video, "approved")
                                }
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {reviewingVideoId === submissionId ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={reviewingVideoId === submissionId}
                                onClick={() =>
                                  handleReviewVideo(video, "rejected")
                                }
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {reviewingVideoId === submissionId ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5" />
                                )}
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {deleteTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Delete this topic?
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Tasks with video submissions cannot be deleted.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(deletingTaskId)}
                onClick={() => setDeleteTask(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingTaskId)}
                onClick={handleDeleteTask}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingTaskId ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TlContentCreators;
