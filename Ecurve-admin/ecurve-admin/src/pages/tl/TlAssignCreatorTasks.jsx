import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Video,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  createContentCreatorTask,
  getContentCreatorTasks,
  getTrainerContentCreators,
  updateContentCreatorContract,
  updateContentCreatorTask,
} from "../../service/api/contentCreator";
import { deleteTrainerCreatorTask } from "../../service/api/trainer";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const getCreatorId = (creator) => creator?._id || creator?.id || "";
const getMonthlyVideoTarget = (creator) =>
  creator?.monthlyVideoTarget ?? creator?.contract?.monthlyVideoTarget;
const getMonthlySalary = (creator) =>
  creator?.monthlySalary ?? creator?.contract?.monthlySalary;

const hasAssignedContract = (creator) => {
  const monthlyVideoTarget = Number(getMonthlyVideoTarget(creator));
  const monthlySalary = Number(getMonthlySalary(creator));
  return (
    Number.isInteger(monthlyVideoTarget) &&
    monthlyVideoTarget > 0 &&
    Number.isFinite(monthlySalary) &&
    monthlySalary >= 0 &&
    getMonthlySalary(creator) !== undefined &&
    getMonthlySalary(creator) !== null &&
    getMonthlySalary(creator) !== ""
  );
};

const getInitialTaskForm = (month = getCurrentMonth()) => ({
  scheduleType: "daily",
  taskDate: "",
  weekStart: "",
  month,
  videoCount: "4",
  title: "",
  script: "",
  logoUrl: "",
  logoFile: null,
});

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const date = new Date(`${String(dateValue).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getTaskPeriod = (task) => {
  const scheduleType = String(task.scheduleType || "daily").toLowerCase();
  if (scheduleType === "weekly") {
    return `${formatDate(task.periodStart || task.weekStart)} – ${formatDate(
      task.periodEnd,
    )}`;
  }
  if (scheduleType === "monthly") {
    const monthValue =
      task.month || String(task.periodStart || "").slice(0, 7);
    if (!monthValue) return "—";
    const [year, month] = monthValue.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
    });
  }
  return formatDate(task.taskDate || task.periodStart);
};

const taskMonth = (payload) => {
  if (payload.scheduleType === "monthly") return payload.month;
  if (payload.scheduleType === "weekly") return payload.weekStart.slice(0, 7);
  return payload.taskDate.slice(0, 7);
};

const isMonday = (dateValue) => {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day).getDay() === 1;
};

const TlAssignCreatorTasks = () => {
  const [creators, setCreators] = useState([]);
  const [selectedCreatorId, setSelectedCreatorId] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(() => getInitialTaskForm());
  const [editingTaskId, setEditingTaskId] = useState("");
  const [logoMode, setLogoMode] = useState("url");
  const [logoFileKey, setLogoFileKey] = useState(0);
  const [loadingCreators, setLoadingCreators] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [savingContract, setSavingContract] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [contractForm, setContractForm] = useState({
    monthlyVideoTarget: "",
    monthlySalary: "",
  });
  const [contractSavedCreatorId, setContractSavedCreatorId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const selectedCreator = creators.find(
    (creator) => getCreatorId(creator) === selectedCreatorId,
  );
  const contractReady =
    hasAssignedContract(selectedCreator) &&
    contractSavedCreatorId === selectedCreatorId;

  useEffect(() => {
    let active = true;

    const loadCreators = async () => {
      try {
        const response = await getTrainerContentCreators();
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load content creators.",
          );
        }
        const creatorList =
          response.creators ||
          response.data?.creators ||
          (Array.isArray(response.data) ? response.data : []);
        if (active) {
          setCreators(creatorList);
          setSelectedCreatorId(getCreatorId(creatorList[0]));
          setContractForm({
            monthlyVideoTarget: String(
              getMonthlyVideoTarget(creatorList[0]) ?? "",
            ),
            monthlySalary: String(getMonthlySalary(creatorList[0]) ?? ""),
          });
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load content creators.",
          );
        }
      } finally {
        if (active) setLoadingCreators(false);
      }
    };

    loadCreators();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCreatorId) return undefined;

    let active = true;
    const loadTasks = async () => {
      try {
        setLoadingTasks(true);
        const response = await getContentCreatorTasks(selectedCreatorId, month);
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load creator tasks.");
        }
        if (active) setTasks(response.tasks || response.data?.tasks || []);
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

    loadTasks();
    return () => {
      active = false;
    };
  }, [selectedCreatorId, month]);

  const reloadTasks = async (creatorId = selectedCreatorId, taskMonth = month) => {
    if (!creatorId) return;
    try {
      setLoadingTasks(true);
      const response = await getContentCreatorTasks(creatorId, taskMonth);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to load creator tasks.");
      }
      setTasks(response.tasks || response.data?.tasks || []);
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

  const resetForm = (formMonth = month) => {
    setForm(getInitialTaskForm(formMonth));
    setLogoMode("url");
    setLogoFileKey((key) => key + 1);
    setEditingTaskId("");
  };

  const handleContractSubmit = async (event) => {
    event.preventDefault();
    if (!selectedCreatorId) return;

    const monthlyVideoTarget = Number(contractForm.monthlyVideoTarget);
    const monthlySalary = Number(contractForm.monthlySalary);
    if (
      !Number.isInteger(monthlyVideoTarget) ||
      monthlyVideoTarget <= 0
    ) {
      setErrorMessage("Monthly video target must be a positive whole number.");
      return;
    }
    if (
      !String(contractForm.monthlySalary).trim() ||
      !Number.isFinite(monthlySalary) ||
      monthlySalary < 0
    ) {
      setErrorMessage("Monthly salary must be a non-negative number.");
      return;
    }

    try {
      setSavingContract(true);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateContentCreatorContract(
        selectedCreatorId,
        monthlyVideoTarget,
        monthlySalary,
      );
      if (!response?.success) {
        throw new Error(
          response?.message ||
            "Failed to assign this creator contract to your trainer account.",
        );
      }

      const responseCreator =
        response.creator ||
        response.contentCreator ||
        response.data?.creator ||
        {};
      setCreators((previous) =>
        previous.map((creator) =>
          getCreatorId(creator) === selectedCreatorId
            ? {
                ...creator,
                ...responseCreator,
                monthlyVideoTarget,
                monthlySalary,
                contract: {
                  ...creator.contract,
                  ...response.contract,
                  ...response.data?.contract,
                  monthlyVideoTarget,
                  monthlySalary,
                },
              }
            : creator,
        ),
      );
      setContractSavedCreatorId(selectedCreatorId);
      setSuccessMessage(
        response.message ||
          "Creator contract assigned to your trainer account. You can now assign tasks.",
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to assign creator contract to your trainer account.",
      );
    } finally {
      setSavingContract(false);
    }
  };

  const buildPayload = (includeCreatorId) => {
    const payload = {
      scheduleType: form.scheduleType,
      videoCount: form.scheduleType === "daily" ? 1 : Number(form.videoCount),
      title: form.title.trim(),
      script: form.script.trim(),
    };
    if (includeCreatorId) payload.creatorId = selectedCreatorId;

    if (form.scheduleType === "daily") payload.taskDate = form.taskDate;
    if (form.scheduleType === "weekly") payload.weekStart = form.weekStart;
    if (form.scheduleType === "monthly") payload.month = form.month;

    if (logoMode === "file" && form.logoFile) {
      payload.logo = form.logoFile;
    } else if (logoMode === "url" && form.logoUrl.trim()) {
      payload.logoUrl = form.logoUrl.trim();
    }
    return payload;
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!contractReady) {
      setErrorMessage(
        "Save this creator's contract with your trainer account before assigning tasks.",
      );
      return;
    }
    if (form.scheduleType === "weekly" && !isMonday(form.weekStart)) {
      setErrorMessage("Weekly schedule must start on a Monday.");
      return;
    }
    if (
      form.scheduleType !== "daily" &&
      (!Number.isInteger(Number(form.videoCount)) ||
        Number(form.videoCount) <= 0)
    ) {
      setErrorMessage("Video count must be a positive whole number.");
      return;
    }

    const payload = buildPayload(!editingTaskId);
    try {
      setSavingTask(true);
      const response = editingTaskId
        ? await updateContentCreatorTask(editingTaskId, payload)
        : await createContentCreatorTask(payload);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to save creator task.");
      }

      const nextMonth = taskMonth(payload);
      resetForm(nextMonth);
      setSuccessMessage(
        response.message ||
          (editingTaskId ? "Creator task updated." : "Creator task assigned."),
      );
      if (nextMonth !== month) {
        setMonth(nextMonth);
      } else {
        await reloadTasks(selectedCreatorId, month);
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to save creator task.",
      );
    } finally {
      setSavingTask(false);
    }
  };

  const startEditingTask = (task) => {
    const scheduleType = String(task.scheduleType || "daily").toLowerCase();
    const periodStart = String(task.periodStart || task.taskDate || "").slice(
      0,
      10,
    );
    setForm({
      scheduleType,
      taskDate: task.taskDate
        ? String(task.taskDate).slice(0, 10)
        : periodStart,
      weekStart: task.weekStart
        ? String(task.weekStart).slice(0, 10)
        : periodStart,
      month: task.month || periodStart.slice(0, 7) || month,
      videoCount: String(task.videoCount ?? (scheduleType === "daily" ? 1 : "")),
      title: task.title || "",
      script: task.script || "",
      logoUrl: task.logoUrl || "",
      logoFile: null,
    });
    setLogoMode("url");
    setLogoFileKey((key) => key + 1);
    setEditingTaskId(task._id || task.id);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleCreatorChange = (event) => {
    const creatorId = event.target.value;
    const creator = creators.find((item) => getCreatorId(item) === creatorId);
    setSelectedCreatorId(creatorId);
    setContractForm({
      monthlyVideoTarget: String(getMonthlyVideoTarget(creator) ?? ""),
      monthlySalary: String(getMonthlySalary(creator) ?? ""),
    });
    setContractSavedCreatorId("");
    setTasks([]);
    setLoadingTasks(Boolean(creatorId));
    setErrorMessage("");
    setSuccessMessage("");
    resetForm();
  };

  const handleMonthChange = (event) => {
    const nextMonth = event.target.value;
    setMonth(nextMonth);
    setTasks([]);
    setErrorMessage("");
    resetForm(nextMonth);
  };

  const handleScheduleChange = (event) => {
    const scheduleType = event.target.value;
    setForm((previous) => ({
      ...previous,
      scheduleType,
      videoCount:
        scheduleType === "daily"
          ? "1"
          : scheduleType === "weekly"
            ? "4"
            : "5",
    }));
    setErrorMessage("");
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete || deletingTask) return;
    const taskId = taskToDelete._id || taskToDelete.id;
    if (!taskId) {
      setDeleteError("Task ID is missing; the task cannot be deleted.");
      return;
    }

    try {
      setDeletingTask(true);
      setDeleteError("");
      const response = await deleteTrainerCreatorTask(taskId);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to delete creator task.");
      }

      setTasks((previous) =>
        previous.filter((task) => (task._id || task.id) !== taskId),
      );
      if (editingTaskId === taskId) resetForm();
      setTaskToDelete(null);
      setSuccessMessage(response.message || "Creator task deleted.");
      setErrorMessage("");
    } catch (error) {
      setDeleteError(
        error.response?.status === 409
          ? error.response?.data?.message ||
              "This task has submitted videos and cannot be deleted."
          : error.response?.data?.message ||
              error.message ||
              "Failed to delete creator task.",
      );
    } finally {
      setDeletingTask(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Assign Creator Tasks" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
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
                Schedule creator work
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                First save the selected creator's contract for your trainer
                account, then assign daily, weekly, or monthly video tasks.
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
                  className="min-w-52 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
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
                      {creator.name} · {creator.email}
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
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-sky-500"
                />
              </label>
            </div>
          </section>

          {selectedCreator && (
            <section
              className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                contractReady
                  ? "border-sky-100 bg-sky-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {selectedCreator.name}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  {contractReady
                    ? `Trainer contract saved: ${getMonthlyVideoTarget(selectedCreator)} videos/month · ₹${Number(
                        getMonthlySalary(selectedCreator),
                      ).toLocaleString("en-IN")}/month`
                    : "Save the contract using this trainer account before assigning creator tasks."}
                </p>
              </div>
              <span
                className={`w-fit rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                  contractReady
                    ? "border-sky-200 bg-white text-sky-700"
                    : "border-amber-200 bg-white text-amber-700"
                }`}
              >
                {contractReady ? "Ready for tasks" : "Trainer contract required"}
              </span>
            </section>
          )}

          {selectedCreator && (
            <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Assign contract to this trainer
                </h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  This saves the selected creator's contract against your
                  trainer account. Use the same creator selected above before
                  assigning tasks.
                </p>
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
                    min="1"
                    step="1"
                    required
                    inputMode="numeric"
                    value={contractForm.monthlyVideoTarget}
                    onChange={(event) =>
                      setContractForm((previous) => ({
                        ...previous,
                        monthlyVideoTarget: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Monthly salary (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    inputMode="decimal"
                    value={contractForm.monthlySalary}
                    onChange={(event) =>
                      setContractForm((previous) => ({
                        ...previous,
                        monthlySalary: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                  />
                </label>
                <button
                  type="submit"
                  disabled={
                    savingContract ||
                    !Number.isInteger(Number(contractForm.monthlyVideoTarget)) ||
                    Number(contractForm.monthlyVideoTarget) <= 0 ||
                    !String(contractForm.monthlySalary).trim() ||
                    !Number.isFinite(Number(contractForm.monthlySalary)) ||
                    Number(contractForm.monthlySalary) < 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingContract ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Save trainer contract
                </button>
              </form>
            </section>
          )}

          {!loadingCreators && creators.length === 0 ? (
            <section className="rounded-3xl border border-dashed border-slate-200 bg-white py-14 text-center">
              <Video className="mx-auto mb-3 h-8 w-8 text-slate-300" />
              <h3 className="text-sm font-bold text-slate-700">
                No creator accounts available
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Ask Admin to create a creator account and assign its contract.
              </p>
            </section>
          ) : selectedCreator ? (
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      {editingTaskId ? (
                        <Pencil className="h-4 w-4 text-sky-600" />
                      ) : (
                        <Plus className="h-4 w-4 text-sky-600" />
                      )}
                      {editingTaskId ? "Edit creator task" : "New creator task"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Choose a schedule and enter the task requirements.
                    </p>
                  </div>
                  {editingTaskId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Cancel editing task"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {!contractReady && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                    Task assignment is disabled until the contract is saved
                    for your trainer account.
                  </div>
                )}

                <form onSubmit={handleTaskSubmit} className="space-y-4">
                  <fieldset
                    disabled={!contractReady || savingTask}
                    className="space-y-4 disabled:opacity-60"
                  >
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600">
                        Schedule
                      </span>
                      <select
                        value={form.scheduleType}
                        onChange={handleScheduleChange}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      >
                        <option value="daily">Daily · one video on a date</option>
                        <option value="weekly">Weekly · videos for a week</option>
                        <option value="monthly">
                          Monthly · videos for a month
                        </option>
                      </select>
                    </label>

                    {form.scheduleType === "daily" && (
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-600">
                          Task date
                        </span>
                        <input
                          type="date"
                          required
                          value={form.taskDate}
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              taskDate: event.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                        />
                        <span className="text-[11px] text-slate-500">
                          Daily schedule assigns 1 video.
                        </span>
                      </label>
                    )}

                    {form.scheduleType === "weekly" && (
                      <>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Week start (Monday)
                          </span>
                          <input
                            type="date"
                            required
                            value={form.weekStart}
                            onChange={(event) =>
                              setForm((previous) => ({
                                ...previous,
                                weekStart: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Videos this week
                          </span>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={form.videoCount}
                            onChange={(event) =>
                              setForm((previous) => ({
                                ...previous,
                                videoCount: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                          />
                        </label>
                      </>
                    )}

                    {form.scheduleType === "monthly" && (
                      <>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Task month
                          </span>
                          <input
                            type="month"
                            required
                            value={form.month}
                            onChange={(event) =>
                              setForm((previous) => ({
                                ...previous,
                                month: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Videos this month
                          </span>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={form.videoCount}
                            onChange={(event) =>
                              setForm((previous) => ({
                                ...previous,
                                videoCount: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                          />
                        </label>
                      </>
                    )}

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600">
                        Task title
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={150}
                        value={form.title}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            title: event.target.value,
                          }))
                        }
                        placeholder="Product launch video"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600">
                        Script / instructions
                      </span>
                      <textarea
                        required
                        rows={4}
                        maxLength={5000}
                        value={form.script}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            script: event.target.value,
                          }))
                        }
                        placeholder="Describe the script or video requirements..."
                        className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <ImagePlus className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-semibold text-slate-600">
                          Brand logo (optional)
                        </span>
                      </div>
                      <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                        {[
                          { value: "url", label: "Logo URL" },
                          { value: "file", label: "Upload file" },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setLogoMode(option.value)}
                            className={`flex-1 rounded-lg px-3 py-2 text-[11px] font-bold ${
                              logoMode === option.value
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-500"
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                      {logoMode === "url" ? (
                        <input
                          type="url"
                          value={form.logoUrl}
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              logoUrl: event.target.value,
                            }))
                          }
                          placeholder="https://example.com/brand-logo.png"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                        />
                      ) : (
                        <input
                          key={logoFileKey}
                          type="file"
                          accept="image/*"
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              logoFile: event.target.files?.[0] || null,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-sky-700"
                        />
                      )}
                      {form.logoFile && logoMode === "file" && (
                        <p className="text-[11px] text-slate-500">
                          Selected: {form.logoFile.name}
                        </p>
                      )}
                    </div>
                  </fieldset>

                  <button
                    type="submit"
                    disabled={!contractReady || savingTask}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingTask ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : editingTaskId ? (
                      <Pencil className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    {editingTaskId ? "Save task changes" : "Assign task"}
                  </button>
                </form>
              </section>

              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <ClipboardList className="h-4 w-4 text-indigo-600" />
                      Scheduled tasks
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedCreator.name} · {month}
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                    {tasks.length}
                  </span>
                </div>

                {loadingTasks ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
                    Loading tasks...
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                    <Video className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                    <p className="text-xs font-semibold text-slate-600">
                      No tasks scheduled for this month
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {tasks.map((task, index) => (
                      <article
                        key={task._id || task.id || index}
                        className="rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-sky-700">
                              {task.scheduleType || "daily"}
                            </span>
                            <h3 className="mt-2 break-words text-sm font-bold text-slate-900">
                              {task.title}
                            </h3>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditingTask(task)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError("");
                                setTaskToDelete(task);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                          {task.script}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Video className="h-3.5 w-3.5 text-indigo-500" />
                            {task.videoCount || 1}{" "}
                            {Number(task.videoCount || 1) === 1
                              ? "video"
                              : "videos"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5 text-sky-500" />
                            {getTaskPeriod(task)}
                          </span>
                          {task.logoUrl && (
                            <a
                              href={task.logoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sky-700 underline"
                            >
                              View logo
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </main>
      </div>
      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        title="Delete creator task?"
        message={`Are you sure you want to delete "${
          taskToDelete?.title || "this creator task"
        }"?`}
        confirmText="Yes, delete"
        isLoading={deletingTask}
        error={deleteError}
        onConfirm={handleDeleteTask}
        onCancel={() => {
          if (!deletingTask) {
            setTaskToDelete(null);
            setDeleteError("");
          }
        }}
      />
    </div>
  );
};

export default TlAssignCreatorTasks;
