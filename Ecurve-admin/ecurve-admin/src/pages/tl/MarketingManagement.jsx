import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Pencil,
  Target,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  createAdminMarketingTarget,
  createMarketingTarget,
  deleteMarketingTarget,
  getMarketingDashboard,
  getMarketingEmployeesWithTargets,
  getMarketingSubmissions,
  getMarketingTargets,
  deleteMarketingSubmission,
  reviewMarketingSubmission,
  updateMarketingTarget,
} from "../../service/api/marketing";

const getList = (response, keys) => {
  for (const key of keys) {
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data?.[key])) return response.data[key];
  }
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getEmployeeId = (employee) => employee?._id || employee?.id || "";
const getTargetId = (target) => target?._id || target?.id || "";
const getSubmissionId = (submission) =>
  submission?._id || submission?.id || submission?.submissionId || "";

const buildAssignedTargetRows = (employees, targetDetails) => {
  const detailsById = new Map(
    targetDetails.map((target) => [getTargetId(target), target]),
  );
  const rows = employees.flatMap((employee) =>
    ["daily", "weekly", "monthly"].flatMap((periodType) =>
      (employee.assignedTargets?.[periodType] || []).map((target) => ({
        ...detailsById.get(getTargetId(target)),
        ...target,
        marketingEmployeeId: employee,
      })),
    ),
  );
  return rows.length ? rows : targetDetails;
};

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

const getEmployeeName = (value) => {
  if (value && typeof value === "object") return value.name || value.email || "—";
  return value || "—";
};

const getCurrentRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem("admin_user") || "{}");
    return String(user?.role || "").toLowerCase().replace(/[\s_-]/g, "");
  } catch {
    return "";
  }
};

const validatePeriodStart = (periodType, periodStart) => {
  if (
    periodType === "weekly" &&
    new Date(`${periodStart}T12:00:00`).getDay() !== 1
  ) {
    return "A weekly target must start on Monday.";
  }
  if (periodType === "monthly" && !periodStart.endsWith("-01")) {
    return "A monthly target must start on the first day of the month.";
  }
  return "";
};

const MarketingManagement = () => {
  const currentRole = getCurrentRole();
  const canDeleteMarketingSubmissions =
    currentRole === "trainer" || currentRole === "tl";
  const [stats, setStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [targets, setTargets] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [submissionsLoading, setSubmissionsLoading] = useState(true);
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetToEdit, setTargetToEdit] = useState(null);
  const [targetEditForm, setTargetEditForm] = useState(null);
  const [savingTargetEdit, setSavingTargetEdit] = useState(false);
  const [targetToDelete, setTargetToDelete] = useState(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [deleteTargetError, setDeleteTargetError] = useState("");
  const [submissionToDelete, setSubmissionToDelete] = useState(null);
  const [deletingSubmission, setDeletingSubmission] = useState(false);
  const [deleteSubmissionError, setDeleteSubmissionError] = useState("");
  const [reviewingId, setReviewingId] = useState("");
  const [targetEmployeeFilter, setTargetEmployeeFilter] = useState("");
  const [targetPeriodFilter, setTargetPeriodFilter] = useState("");
  const [submissionFilters, setSubmissionFilters] = useState({
    status: "",
    date: "",
    targetId: "",
  });
  const [comments, setComments] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [targetForm, setTargetForm] = useState({
    marketingEmployeeId: "",
    periodType: "weekly",
    periodStart: getLocalDate(),
    emailTarget: "",
    whatsappTarget: "",
  });

  const loadOverview = useCallback(() => {
    return Promise.allSettled([
      getMarketingDashboard(),
      getMarketingEmployeesWithTargets(currentRole),
      getMarketingTargets(targetEmployeeFilter),
    ]);
  }, [currentRole, targetEmployeeFilter]);

  const applyOverview = useCallback((results) => {
    const errors = [];
    if (results[0].status === "fulfilled" && results[0].value?.success) {
      setStats(results[0].value.stats || {});
    } else {
      const error =
        results[0].status === "rejected" ? results[0].reason : null;
      errors.push(
        error?.response?.data?.message ||
          error?.message ||
          results[0].value?.message ||
          "Failed to load marketing dashboard.",
      );
    }

    if (results[1].status === "fulfilled" && results[1].value?.success) {
      setEmployees(
        getList(results[1].value, ["employees", "marketingEmployees"]),
      );
    } else {
      const error =
        results[1].status === "rejected" ? results[1].reason : null;
      errors.push(
        error?.response?.data?.message ||
          error?.message ||
          results[1].value?.message ||
          "Failed to load marketing employees.",
      );
    }

    if (results[2].status === "fulfilled" && results[2].value?.success) {
      setTargets(getList(results[2].value, ["targets"]));
    } else {
      const error =
        results[2].status === "rejected" ? results[2].reason : null;
      if (results[0].status === "fulfilled" && results[0].value?.success) {
        setTargets(getList(results[0].value, ["targets"]));
      }
      errors.push(
        error?.response?.data?.message ||
          error?.message ||
          results[2].value?.message ||
          "Failed to load marketing targets.",
      );
    }

    setErrorMessage(errors.join(" "));
    setInitialLoading(false);
  }, []);

  const refreshOverview = useCallback(async () => {
    applyOverview(await loadOverview());
  }, [applyOverview, loadOverview]);

  useEffect(() => {
    let active = true;
    loadOverview().then((results) => {
      if (active) applyOverview(results);
    });
    return () => {
      active = false;
    };
  }, [applyOverview, loadOverview]);

  useEffect(() => {
    let active = true;
    getMarketingSubmissions(submissionFilters)
      .then((response) => {
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load marketing submissions.",
          );
        }
        if (active) {
          setSubmissions(getList(response, ["submissions"]));
        }
      })
      .catch((error) => {
        if (active) {
          setSubmissions([]);
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load marketing submissions.",
          );
        }
      })
      .finally(() => {
        if (active) setSubmissionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [submissionFilters]);

  const reloadAfterChange = async () => {
    setSubmissionsLoading(true);
    try {
      await refreshOverview();
      const response = await getMarketingSubmissions(submissionFilters);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to refresh marketing submissions.",
        );
      }
      setSubmissions(getList(response, ["submissions"]));
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const updateSubmissionFilter = (name, value) => {
    setSubmissionsLoading(true);
    setSubmissionFilters((previous) => ({ ...previous, [name]: value }));
  };

  const handleTargetFormChange = (event) => {
    const { name, value } = event.target;
    setTargetForm((previous) => ({ ...previous, [name]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleTargetEmployeeFilter = (event) => {
    setInitialLoading(true);
    setTargetEmployeeFilter(event.target.value);
  };

  const handleAssignTarget = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const emailTarget = Number(targetForm.emailTarget);
    const whatsappTarget = Number(targetForm.whatsappTarget);
    if (
      !Number.isInteger(emailTarget) ||
      emailTarget < 0 ||
      !Number.isInteger(whatsappTarget) ||
      whatsappTarget < 0
    ) {
      setErrorMessage("Targets must be non-negative whole numbers.");
      return;
    }
    const periodError = validatePeriodStart(
      targetForm.periodType,
      targetForm.periodStart,
    );
    if (periodError) {
      setErrorMessage(periodError);
      return;
    }

    try {
      setSavingTarget(true);
      const createTarget = currentRole === "admin"
        ? createAdminMarketingTarget
        : createMarketingTarget;
      const response = await createTarget({
        ...targetForm,
        emailTarget,
        whatsappTarget,
      });
      if (!response?.success) {
        throw new Error(response?.message || "Failed to assign marketing target.");
      }
      setSuccessMessage(
        response.message || "Marketing target assigned successfully.",
      );
      setTargetForm((previous) => ({
        ...previous,
        emailTarget: "",
        whatsappTarget: "",
      }));
      await reloadAfterChange();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to assign marketing target.",
      );
    } finally {
      setSavingTarget(false);
    }
  };

  const openTargetEditor = (target) => {
    setTargetToEdit(target);
    setTargetEditForm({
      periodType: target.periodType || "weekly",
      periodStart: String(target.periodStart || "").slice(0, 10),
      emailTarget: String(target.emailTarget ?? 0),
      whatsappTarget: String(target.whatsappTarget ?? 0),
    });
  };

  const handleUpdateTarget = async (event) => {
    event.preventDefault();
    const targetId = getTargetId(targetToEdit);
    if (!targetId || !targetEditForm) return;

    const emailTarget = Number(targetEditForm.emailTarget);
    const whatsappTarget = Number(targetEditForm.whatsappTarget);
    if (
      !Number.isInteger(emailTarget) ||
      emailTarget < 0 ||
      !Number.isInteger(whatsappTarget) ||
      whatsappTarget < 0
    ) {
      setErrorMessage("Targets must be non-negative whole numbers.");
      return;
    }

    const periodError = validatePeriodStart(
      targetEditForm.periodType,
      targetEditForm.periodStart,
    );
    if (periodError) {
      setErrorMessage(periodError);
      return;
    }

    try {
      setSavingTargetEdit(true);
      setErrorMessage("");
      const response = await updateMarketingTarget(targetId, {
        emailTarget,
        whatsappTarget,
        periodType: targetEditForm.periodType,
        periodStart: targetEditForm.periodStart,
      });
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update marketing target.");
      }

      setTargetToEdit(null);
      setTargetEditForm(null);
      setSuccessMessage(response.message || "Marketing target updated.");
      await refreshOverview();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update marketing target.",
      );
    } finally {
      setSavingTargetEdit(false);
    }
  };

  const handleDeleteTarget = async () => {
    const targetId = getTargetId(targetToDelete);
    if (!targetId) return;

    try {
      setDeletingTarget(true);
      setDeleteTargetError("");
      const response = await deleteMarketingTarget(targetId);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to delete marketing target.");
      }

      setTargetToDelete(null);
      setSuccessMessage(response.message || "Marketing target deleted.");
      await refreshOverview();
    } catch (error) {
      setDeleteTargetError(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete marketing target.",
      );
    } finally {
      setDeletingTarget(false);
    }
  };

  const handleReview = async (submission, status) => {
    const submissionId = getSubmissionId(submission);
    if (!submissionId) {
      setErrorMessage("This submission does not have a valid ID.");
      return;
    }

    try {
      setReviewingId(submissionId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await reviewMarketingSubmission(
        submissionId,
        status,
        comments[submissionId] || "",
      );
      if (!response?.success) {
        throw new Error(response?.message || "Failed to review submission.");
      }
      setSuccessMessage(
        response.message ||
          `Submission ${status === "approved" ? "approved" : "rejected"}.`,
      );
      await reloadAfterChange();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to review submission.",
      );
    } finally {
      setReviewingId("");
    }
  };

  const handleDeleteSubmission = async () => {
    const submissionId = getSubmissionId(submissionToDelete);
    if (!submissionId) {
      setDeleteSubmissionError("This submission does not have a valid ID.");
      return;
    }

    try {
      setDeletingSubmission(true);
      setDeleteSubmissionError("");
      const response = await deleteMarketingSubmission(submissionId);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to permanently delete submission.",
        );
      }

      setSubmissionToDelete(null);
      setSuccessMessage(response.message || "Marketing submission deleted.");
      await reloadAfterChange();
    } catch (error) {
      setDeleteSubmissionError(
        error.response?.data?.message ||
          error.message ||
          "Failed to permanently delete submission.",
      );
    } finally {
      setDeletingSubmission(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const visibleTargets = buildAssignedTargetRows(employees, targets).filter(
    (target) => {
      const employeeId = getEmployeeId(target.marketingEmployeeId);
      return (
        (!targetEmployeeFilter || employeeId === targetEmployeeFilter) &&
        (!targetPeriodFilter || target.periodType === targetPeriodFilter)
      );
    },
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Marketing Targets & Reviews" />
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

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Marketing employees",
                value: stats?.totalMarketingEmployees ?? 0,
                icon: Users,
                style: "bg-sky-50 text-sky-700",
              },
              {
                label: "Assigned employees",
                value: stats?.assignedMarketingEmployees ?? 0,
                icon: Target,
                style: "bg-violet-50 text-violet-700",
              },
              {
                label: "Pending submissions",
                value: stats?.pendingSubmissions ?? 0,
                icon: ClipboardCheck,
                style: "bg-amber-50 text-amber-700",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.label}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      {item.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {item.value}
                    </p>
                  </div>
                  <span className={`rounded-xl p-3 ${item.style}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                </article>
              );
            })}
          </section>

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Assign a marketing target
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {currentRole === "admin"
                    ? "This target will be visible to all trainers."
                    : "Set a target for your assigned marketing employee."}
                </p>
              </div>
            </div>

            <form onSubmit={handleAssignTarget} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Marketing employee
                  </span>
                  <select
                    name="marketingEmployeeId"
                    value={targetForm.marketingEmployeeId}
                    onChange={handleTargetFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  >
                    <option value="">Select employee</option>
                    {employees.map((employee) => (
                      <option
                        key={getEmployeeId(employee)}
                        value={getEmployeeId(employee)}
                      >
                        {employee.name} · {employee.email}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Period
                  </span>
                  <select
                    name="periodType"
                    value={targetForm.periodType}
                    onChange={handleTargetFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm capitalize text-slate-800 outline-none focus:border-sky-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Period start
                  </span>
                  <input
                    name="periodStart"
                    type="date"
                    value={targetForm.periodStart}
                    onChange={handleTargetFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Email target
                  </span>
                  <input
                    name="emailTarget"
                    type="number"
                    min="0"
                    step="1"
                    value={targetForm.emailTarget}
                    onChange={handleTargetFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    WhatsApp target
                  </span>
                  <input
                    name="whatsappTarget"
                    type="number"
                    min="0"
                    step="1"
                    value={targetForm.whatsappTarget}
                    onChange={handleTargetFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={savingTarget || employees.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingTarget ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Target className="h-4 w-4" />
                )}
                Assign target
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Assigned targets
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Approved submissions count toward productivity.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                Employee
                <select
                  value={targetEmployeeFilter}
                  onChange={handleTargetEmployeeFilter}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="">All employees</option>
                  {employees.map((employee) => (
                    <option key={getEmployeeId(employee)} value={getEmployeeId(employee)}>
                      {employee.name}
                      {Number.isFinite(employee.assignedTargets?.total)
                        ? ` · ${employee.assignedTargets.total} targets`
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                Period
                <select
                  value={targetPeriodFilter}
                  onChange={(event) => setTargetPeriodFilter(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-sky-500"
                >
                  <option value="">All periods</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
            </div>
            {initialLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading marketing data...
              </div>
            ) : visibleTargets.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                {targetEmployeeFilter || targetPeriodFilter
                  ? "No targets match these filters."
                  : "No targets assigned yet."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Employee</th>
                      <th className="px-6 py-3 font-semibold">Period</th>
                      <th className="px-6 py-3 font-semibold">Email</th>
                      <th className="px-6 py-3 font-semibold">WhatsApp</th>
                      <th className="px-6 py-3 font-semibold">Productivity</th>
                      <th className="px-6 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleTargets.map((target, index) => {
                      const employee =
                        target.marketingEmployeeId || target.marketingEmployee;
                      return (
                        <tr key={getTargetId(target) || index}>
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {getEmployeeName(employee)}
                            </p>
                            {employee?.email && (
                              <p className="text-xs text-slate-500">{employee.email}</p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm capitalize text-slate-600">
                            {target.periodType || "—"}
                            <p className="mt-1 text-xs text-slate-400">
                              {formatDate(target.periodStart)} – {formatDate(target.periodEnd)}
                            </p>
                            <span
                              className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                target.assignmentScope === "all_trainers"
                                  ? "bg-violet-50 text-violet-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {target.assignmentScope === "all_trainers"
                                ? "All trainers"
                                : "Trainer target"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            <span className="font-semibold">
                              {target.approvedEmails ?? 0}
                            </span>{" "}
                            / {target.emailTarget ?? 0}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            <span className="font-semibold">
                              {target.approvedWhatsappMessages ?? 0}
                            </span>{" "}
                            / {target.whatsappTarget ?? 0}
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                            {target.productivityPercent ?? 0}%
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openTargetEditor(target)}
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteTargetError("");
                                  setTargetToDelete(target);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:px-7 sm:py-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Marketing submissions
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Review employee proof; only approved work counts toward productivity.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Status
                  </span>
                  <select
                    value={submissionFilters.status}
                    onChange={(event) =>
                      updateSubmissionFilter("status", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Date
                  </span>
                  <input
                    type="date"
                    value={submissionFilters.date}
                    onChange={(event) =>
                      updateSubmissionFilter("date", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Target
                  </span>
                  <select
                    value={submissionFilters.targetId}
                    onChange={(event) =>
                      updateSubmissionFilter("targetId", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="">All targets</option>
                    {targets.map((target) => (
                      <option key={getTargetId(target)} value={getTargetId(target)}>
                        {getEmployeeName(
                          target.marketingEmployeeId || target.marketingEmployee,
                        )}{" "}
                        · {target.periodType} · {formatDate(target.periodStart)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {submissionsLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading submissions...
              </div>
            ) : submissions.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                No submissions match these filters.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {submissions.map((submission, index) => {
                  const submissionId = getSubmissionId(submission);
                  const employee =
                    submission.marketingEmployeeId ||
                    submission.marketingEmployee ||
                    submission.employee;
                  const proofUrl =
                    submission.proofUrl ||
                    submission.proof?.url ||
                    submission.attachmentUrl ||
                    submission.imageUrl ||
                    submission.fileUrl ||
                    submission.url;
                  const content =
                    submission.message ||
                    submission.text ||
                    submission.description ||
                    submission.content;
                  const status = submission.status || submission.reviewStatus || "pending";
                  return (
                    <article
                      key={submissionId || index}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {getEmployeeName(employee)}
                            {employee?.email ? (
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                {employee.email}
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {submission.channel || submission.type || submission.submissionType || "Marketing work"}
                            {" · "}
                            {formatDate(
                              submission.submittedAt ||
                                submission.createdAt ||
                                submission.date,
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                            {status}
                          </span>
                          {canDeleteMarketingSubmissions && submissionId && (
                            <button
                              type="button"
                              disabled={deletingSubmission}
                              onClick={() => {
                                setDeleteSubmissionError("");
                                setSubmissionToDelete(submission);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      {content && (
                        <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                          {content}
                        </p>
                      )}
                      {submission.attachmentUrl && (
                        <a
                          href={submission.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block"
                        >
                          <img
                            src={submission.attachmentUrl}
                            alt={`${getEmployeeName(employee)} submission proof`}
                            className="max-h-96 max-w-full rounded-xl border border-slate-200 object-contain"
                          />
                        </a>
                      )}
                      {proofUrl && (
                        <a
                          href={proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
                        >
                          View proof <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {status === "pending" && submissionId && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                          <input
                            value={comments[submissionId] || ""}
                            onChange={(event) =>
                              setComments((previous) => ({
                                ...previous,
                                [submissionId]: event.target.value,
                              }))
                            }
                            placeholder="Optional review comment"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            disabled={reviewingId === submissionId}
                            onClick={() => handleReview(submission, "approved")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {reviewingId === submissionId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === submissionId}
                            onClick={() => handleReview(submission, "rejected")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <XCircle className="h-4 w-4" />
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
      {targetToEdit && targetEditForm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!savingTargetEdit) {
              setTargetToEdit(null);
              setTargetEditForm(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-marketing-target-title"
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="edit-marketing-target-title"
              className="text-base font-bold text-slate-900"
            >
              Update marketing target
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {getEmployeeName(
                targetToEdit.marketingEmployeeId ||
                  targetToEdit.marketingEmployee,
              )}
              {" · "}period end will be recalculated automatically.
            </p>
            <form onSubmit={handleUpdateTarget} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Period
                  </span>
                  <select
                    value={targetEditForm.periodType}
                    onChange={(event) =>
                      setTargetEditForm((previous) => ({
                        ...previous,
                        periodType: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm capitalize outline-none focus:border-sky-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Period start
                  </span>
                  <input
                    type="date"
                    value={targetEditForm.periodStart}
                    onChange={(event) =>
                      setTargetEditForm((previous) => ({
                        ...previous,
                        periodStart: event.target.value,
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Email target
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={targetEditForm.emailTarget}
                    onChange={(event) =>
                      setTargetEditForm((previous) => ({
                        ...previous,
                        emailTarget: event.target.value,
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    WhatsApp target
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={targetEditForm.whatsappTarget}
                    onChange={(event) =>
                      setTargetEditForm((previous) => ({
                        ...previous,
                        whatsappTarget: event.target.value,
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingTargetEdit}
                  onClick={() => {
                    setTargetToEdit(null);
                    setTargetEditForm(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTargetEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {savingTargetEdit && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Save changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      <ConfirmModal
        isOpen={Boolean(targetToDelete)}
        title="Delete marketing target?"
        message="This target will be hidden from active target lists. Its submission and review history will be preserved."
        confirmText="Delete target"
        isLoading={deletingTarget}
        error={deleteTargetError}
        onConfirm={handleDeleteTarget}
        onCancel={() => {
          if (!deletingTarget) {
            setTargetToDelete(null);
            setDeleteTargetError("");
          }
        }}
      />
      <ConfirmModal
        isOpen={Boolean(submissionToDelete)}
        title="Permanently delete this marketing upload?"
        message="You can delete only marketing tasks assigned to you. This permanently deletes the submission. If it was approved, it will also be removed from productivity totals. This action cannot be undone."
        confirmText="Delete submission"
        isLoading={deletingSubmission}
        error={deleteSubmissionError}
        onConfirm={handleDeleteSubmission}
        onCancel={() => {
          if (!deletingSubmission) {
            setSubmissionToDelete(null);
            setDeleteSubmissionError("");
          }
        }}
      />
    </div>
  );
};

export default MarketingManagement;
