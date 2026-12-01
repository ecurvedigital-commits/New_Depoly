import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DollarSign,
  ExternalLink,
  Loader2,
  Search,
  Trash2,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  deleteTrainerLeadGeneratorLead,
  getTrainerLeadGeneratorLeads,
  reviewTrainerLead,
  updateTrainerLeadGeneratorRate,
} from "../../service/api/leadGenerator";

const getList = (response, keys) => {
  for (const key of keys) {
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data?.[key])) return response.data[key];
    if (Array.isArray(response?.data?.data?.[key])) {
      return response.data.data[key];
    }
  }
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getId = (value) => {
  if (value && typeof value === "object") {
    return value._id || value.id || value.userId || "";
  }
  return value || "";
};

const getLeadGeneratorId = (lead) =>
  getId(
    lead?.leadGeneratorId ||
      lead?.leadGenerator ||
      lead?.employee ||
      lead?.userId ||
      lead?.user,
  );

const getLeadId = (lead) =>
  lead?._id || lead?.id || lead?.taskId || lead?.leadId || "";

const getStatus = (lead) =>
  String(lead?.reviewStatus || lead?.status || "pending").toLowerCase();

const getLeadDate = (lead) =>
  lead?.taskDate ||
  lead?.leadDate ||
  lead?.date ||
  lead?.createdAt ||
  lead?.submittedAt ||
  "";

const toDateOnly = (value) => {
  if (!value) return "";
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

const getMonthlySalary = (employee) =>
  employee?.monthlyBaseSalary ??
  employee?.baseSalary ??
  employee?.monthlySalary ??
  employee?.salary;

const getRate = (employee) =>
  employee?.perLeadRate ??
  employee?.ratePerLead ??
  employee?.leadRate ??
  employee?.incentiveRate;

const formatMoney = (value) => {
  if (value === undefined || value === null || value === "") {
    return "Not provided";
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (value) => {
  const dateOnly = toDateOnly(value);
  if (!dateOnly) return "—";
  const [year, month, day] = dateOnly.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatDate(value);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const calculateProductivity = (approvedLeads, month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  if (!year || !monthNumber) return 0;

  const approvedDays = new Set(
    approvedLeads.map((lead) => toDateOnly(getLeadDate(lead))).filter(Boolean),
  );
  const today = getLocalDate();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  let score = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    if (approvedDays.has(date)) {
      score += 1;
    } else if (date < today) {
      score -= 1;
    }
  }
  return score;
};

const getStatusStyle = (status) => {
  if (status === "approved") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status === "rejected") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const TlLeadGenerators = () => {
  const [leads, setLeads] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [month, setMonth] = useState(() => getLocalDate().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState("pending");
  const [leadGeneratorFilter, setLeadGeneratorFilter] = useState("");
  const [rateDraft, setRateDraft] = useState("");
  const [rateOverrides, setRateOverrides] = useState({});
  const [comments, setComments] = useState({});
  const [leadToDelete, setLeadToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [savingRate, setSavingRate] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [leadsLoadError, setLeadsLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [approvedDate, setApprovedDate] = useState(getLocalDate);
  const [dateApprovedLeads, setDateApprovedLeads] = useState([]);
  const [dateApprovedLoading, setDateApprovedLoading] = useState(true);
  const [dateApprovedError, setDateApprovedError] = useState("");
  const [approvedLeadsRefresh, setApprovedLeadsRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.resolve()
      .then(() => {
        if (active) setLeadsLoading(true);
        return getTrainerLeadGeneratorLeads({ month });
      })
      .then((response) => {
        if (!active) return;
        if (response?.success === false) {
          throw new Error(response.message || "Failed to load lead submissions.");
        }
        setLeads(getList(response, ["leads", "tasks", "submissions"]));
        setLeadsLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        setLeads([]);
        setLeadsLoadError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load lead submissions.",
        );
      })
      .finally(() => {
        if (active) setLeadsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month]);

  useEffect(() => {
    let active = true;
    const loadDateApprovedLeads = async () => {
      try {
        setDateApprovedLoading(true);
        setDateApprovedError("");
        const response = await getTrainerLeadGeneratorLeads({
          status: "approved",
          date: approvedDate,
        });
        if (response?.success === false) {
          throw new Error(
            response.message || "Failed to load approved leads for this date.",
          );
        }
        const list = getList(response, ["leads", "tasks", "submissions"]);
        if (active) setDateApprovedLeads(list);
      } catch (error) {
        if (!active) return;
        setDateApprovedLeads([]);
        setDateApprovedError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load approved leads for this date.",
        );
      } finally {
        if (active) setDateApprovedLoading(false);
      }
    };

    loadDateApprovedLeads();
    return () => {
      active = false;
    };
  }, [approvedDate, approvedLeadsRefresh]);

  const employees = useMemo(() => {
    const employeesById = new Map();
    leads.forEach((lead) => {
      const generator =
        lead.leadGeneratorId ||
        lead.leadGenerator ||
        lead.employee ||
        lead.userId ||
        lead.user;
      const id = getId(generator);
      if (!id) return;

      const existing = employeesById.get(id);
      const currentTaskDate = Date.parse(
        lead.createdAt || lead.taskDate || "",
      ) || 0;
      const existingTaskDate = existing?._latestTaskDate || 0;
      if (existing && currentTaskDate < existingTaskDate) return;

      employeesById.set(id, {
        ...(typeof generator === "object"
          ? generator
          : { _id: id, name: lead.leadGeneratorName || "Lead Generator" }),
        perLeadRate:
          lead.rateAtSubmission ??
          (typeof generator === "object" ? getRate(generator) : undefined),
        _latestTaskDate: currentTaskDate,
      });
    });
    return Array.from(employeesById.values());
  }, [leads]);

  const activeEmployeeId =
    selectedEmployeeId || getId(employees[0]) || "";
  const selectedEmployee = employees.find(
    (employee) => getId(employee) === activeEmployeeId,
  );
  const selectedRate =
    rateOverrides[activeEmployeeId] ??
    (selectedEmployee ? getRate(selectedEmployee) : undefined);
  const currentRate =
    rateDraft === "" ? (selectedRate ?? "") : rateDraft;

  const employeeLeads = useMemo(
    () =>
      leads.filter(
        (lead) => getLeadGeneratorId(lead) === activeEmployeeId,
      ),
    [leads, activeEmployeeId],
  );

  const monthLeads = useMemo(
    () =>
      employeeLeads.filter((lead) =>
        toDateOnly(getLeadDate(lead)).startsWith(month),
      ),
    [employeeLeads, month],
  );

  const approvedLeads = monthLeads.filter(
    (lead) => getStatus(lead) === "approved",
  );
  const productivity = calculateProductivity(approvedLeads, month);
  const incentive = approvedLeads.reduce((total, lead) => {
    const submittedIncentive = lead.incentiveAmount;
    if (
      submittedIncentive !== undefined &&
      submittedIncentive !== null &&
      submittedIncentive !== ""
    ) {
      return total + (Number(submittedIncentive) || 0);
    }
    return total + (Number(lead.rateAtSubmission ?? selectedRate) || 0);
  }, 0);
  const visibleLeads = leads.filter((lead) => {
    const matchesMonth = toDateOnly(getLeadDate(lead)).startsWith(month);
    const matchesStatus =
      !statusFilter || getStatus(lead) === statusFilter;
    const matchesGenerator =
      !leadGeneratorFilter ||
      getLeadGeneratorId(lead) === leadGeneratorFilter;
    return matchesMonth && matchesStatus && matchesGenerator;
  });

  const handleSaveRate = async (event) => {
    event.preventDefault();
    const rate = Number(currentRate);
    if (!activeEmployeeId) {
      setErrorMessage("Select a lead generator before updating the rate.");
      return;
    }
    if (
      currentRate === "" ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(currentRate).trim())
    ) {
      setErrorMessage(
        "Enter a positive per-lead rate with no more than 2 decimal places.",
      );
      return;
    }

    try {
      setSavingRate(true);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateTrainerLeadGeneratorRate(
        activeEmployeeId,
        rate,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Failed to update lead rate.");
      }

      setRateOverrides((previous) => ({
        ...previous,
        [activeEmployeeId]: rate,
      }));
      setRateDraft("");
      setSuccessMessage(response?.message || "Per-lead rate updated.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update lead rate.",
      );
    } finally {
      setSavingRate(false);
    }
  };

  const handleReview = async (lead, status) => {
    const taskId = getLeadId(lead);
    if (!taskId) {
      setErrorMessage("This lead submission does not have a valid ID.");
      return;
    }

    try {
      setReviewingId(taskId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await reviewTrainerLead(
        taskId,
        status,
        comments[taskId] || "",
      );
      if (response?.success === false) {
        throw new Error(response.message || "Failed to review lead.");
      }

      const updatedLead =
        response?.lead ||
        response?.task ||
        response?.data?.lead ||
        response?.data?.task ||
        (response?.data?._id ? response.data : null);
      setLeads((previous) => {
        const updated = previous.map((item) =>
          getLeadId(item) === taskId
            ? {
                ...item,
                ...(updatedLead || {}),
                status: updatedLead?.status || status,
                reviewStatus: updatedLead?.status || status,
                reviewComment:
                  updatedLead?.reviewComment ??
                  comments[taskId] ??
                  item.reviewComment,
              }
            : item,
        );
        return statusFilter && statusFilter !== status
          ? updated.filter((item) => getLeadId(item) !== taskId)
          : updated;
      });
      if (status === "approved") {
        setApprovedLeadsRefresh((previous) => previous + 1);
      }
      setSuccessMessage(
        response?.message || `Lead ${status} successfully.`,
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to review lead.",
      );
    } finally {
      setReviewingId("");
    }
  };

  const handleDelete = async () => {
    const taskId = getLeadId(leadToDelete);
    if (!taskId) {
      setDeleteError("This lead submission does not have a valid ID.");
      return;
    }

    try {
      setDeletingId(taskId);
      setDeleteError("");
      const response = await deleteTrainerLeadGeneratorLead(taskId);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to permanently delete lead submission.",
        );
      }

      setLeads((previous) =>
        previous.filter((lead) => getLeadId(lead) !== taskId),
      );
      setLeadToDelete(null);
      setSuccessMessage(
        response.message || "Lead submission deleted successfully.",
      );
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to permanently delete lead submission.",
      );
    } finally {
      setDeletingId("");
    }
  };

  const displayedError = errorMessage || leadsLoadError;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Lead Generators" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          {(displayedError || successMessage) && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-2xl border p-4 text-xs font-semibold ${
                displayedError
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {displayedError ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {displayedError || successMessage}
            </div>
          )}

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-7 sm:py-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <CalendarDays className="h-5 w-5 text-indigo-600" />
                  Approved leads by date
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Review the selected day’s leads and latest Meeting Coordinator updates.
                </p>
              </div>
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-500">
                  Lead date
                </span>
                <input
                  type="date"
                  value={approvedDate}
                  onChange={(event) => setApprovedDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </label>
            </div>

            {dateApprovedError ? (
              <p role="alert" className="p-6 text-sm text-rose-700">
                {dateApprovedError}
              </p>
            ) : dateApprovedLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading approved leads...
              </div>
            ) : dateApprovedLeads.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                No approved leads found for this date.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {dateApprovedLeads.map((lead, index) => {
                  const leadId = getLeadId(lead) || index;
                  const meetingStatus = String(
                    lead.meetingStatus || "pending",
                  ).toLowerCase();
                  const title =
                    lead.title ||
                    lead.leadName ||
                    lead.name ||
                    lead.companyName ||
                    "Approved lead";
                  const screenshotUrl = lead.meetingStatusScreenshotUrl;
                  return (
                    <article
                      key={leadId}
                      className="flex flex-col gap-3 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {lead.leadGeneratorId?.name ||
                              lead.leadGenerator?.name ||
                              "Lead Generator"}
                            {lead.leadGeneratorId?.email
                              ? ` · ${lead.leadGeneratorId.email}`
                              : ""}
                            {" · "}
                            {formatDate(lead.taskDate || lead.leadDate)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(meetingStatus)}`}
                        >
                          Meeting: {meetingStatus.replace("_", " ")}
                        </span>
                      </div>
                      {(lead.meetingStatusUpdatedBy?.name ||
                        lead.meetingStatusUpdatedAt) && (
                        <p className="text-xs text-slate-500">
                          Meeting status updated
                          {lead.meetingStatusUpdatedBy?.name
                            ? ` by ${lead.meetingStatusUpdatedBy.name}`
                            : ""}
                          {lead.meetingStatusUpdatedAt
                            ? ` · ${formatDateTime(lead.meetingStatusUpdatedAt)}`
                            : ""}
                        </p>
                      )}
                      {screenshotUrl && (
                        <a
                          href={screenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-fit max-w-full"
                        >
                          <img
                            src={screenshotUrl}
                            alt={`Meeting status screenshot for ${title}`}
                            className="max-h-72 max-w-full rounded-xl border border-slate-200 object-contain"
                          />
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800">
                            Open meeting status screenshot
                            <ExternalLink className="h-3.5 w-3.5" />
                          </span>
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-2xl bg-indigo-50 p-3 text-indigo-600">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Lead generator management
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Set the trainer incentive rate and review submitted leads.
                </p>
              </div>
            </div>

            {leadsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading lead generators...
              </div>
            ) : employees.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No lead generators found.
              </p>
            ) : (
              <>
                <label className="block max-w-xl space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">
                    Select lead generator
                  </span>
                  <select
                    value={activeEmployeeId}
                    onChange={(event) => {
                      setSelectedEmployeeId(event.target.value);
                      setRateDraft("");
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500"
                  >
                    {employees.map((employee, index) => (
                      <option
                        key={getId(employee) || index}
                        value={getId(employee)}
                      >
                        {employee.name || employee.email || "Lead generator"}
                        {employee.email && employee.name
                          ? ` · ${employee.email}`
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedEmployee && (
                  <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_auto]">
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Admin monthly base salary
                        </p>
                        <p className="mt-2 text-lg font-bold text-slate-900">
                          {formatMoney(getMonthlySalary(selectedEmployee))}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Trainer per-lead rate
                        </p>
                        <p className="mt-2 text-lg font-bold text-indigo-700">
                          {formatMoney(selectedRate)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Approved leads this month
                        </p>
                        <p className="mt-2 text-lg font-bold text-emerald-700">
                          {approvedLeads.length}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Approved-lead incentive
                        </p>
                        <p className="mt-2 text-lg font-bold text-emerald-700">
                          {formatMoney(incentive)}
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={handleSaveRate}
                      className="flex flex-col gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:flex-row sm:items-end"
                    >
                      <label className="space-y-1">
                        <span className="block text-[11px] font-semibold text-slate-600">
                          Set rate per approved lead
                        </span>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={currentRate}
                          onChange={(event) => setRateDraft(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 sm:w-40"
                          aria-label="Rate per approved lead"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={savingRate}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingRate ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <DollarSign className="h-4 w-4" />
                        )}
                        Save rate
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-7 sm:py-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <UserRound className="h-5 w-5 text-indigo-600" />
                  Lead submissions
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Only approved leads contribute to incentive and daily
                  productivity.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Lead generator
                  </span>
                  <select
                    value={leadGeneratorFilter}
                    onChange={(event) =>
                      setLeadGeneratorFilter(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">All lead generators</option>
                    {employees.map((employee, index) => (
                      <option
                        key={getId(employee) || index}
                        value={getId(employee)}
                      >
                        {employee.name || employee.email || "Lead generator"}
                      </option>
                    ))}
                  </select>
                </label>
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
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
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

            <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-600 sm:px-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5">
                <Clock3 className="h-3.5 w-3.5 text-indigo-500" />
                Productivity:{" "}
                <strong className={productivity < 0 ? "text-rose-700" : "text-slate-800"}>
                  {productivity > 0 ? `+${productivity}` : productivity}
                </strong>
              </span>
              <span className="self-center text-[11px] text-slate-400">
                Approved day: +1; completed day without an approved lead: -1.
                Incomplete and future days are not penalized.
              </span>
            </div>

            {leadsLoading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading leads...
              </div>
            ) : visibleLeads.length === 0 ? (
              <div className="p-12 text-center">
                <Search className="mx-auto mb-3 h-7 w-7 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">
                  No lead submissions found
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Try another month or review status.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {visibleLeads.map((lead, index) => {
                  const leadId = getLeadId(lead);
                  const status = getStatus(lead);
                  const title =
                    lead.leadName ||
                    lead.name ||
                    lead.companyName ||
                    lead.title ||
                    "Lead submission";
                  const description =
                    lead.description || lead.notes || lead.details || "";
                  const screenshotUrl =
                    lead.screenshotUrl || lead.proofUrl || lead.imageUrl;
                  const meetingStatus = String(
                    lead.meetingStatus || "pending",
                  ).toLowerCase();
                  const meetingStatusScreenshotUrl =
                    lead.meetingStatusScreenshotUrl;
                  const contact = [
                    lead.email,
                    lead.phone || lead.mobile,
                    lead.companyName && lead.companyName !== title
                      ? lead.companyName
                      : "",
                  ].filter(Boolean);

                  return (
                    <article
                      key={leadId || index}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900">
                            {title}
                          </h3>
                          {contact.length > 0 && (
                            <p className="mt-1 break-words text-xs text-slate-500">
                              {contact.join(" · ")}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(status)}`}
                          >
                            {status}
                          </span>
                          {status === "approved" && (
                            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold capitalize text-indigo-700">
                              Meeting: {meetingStatus.replace("_", " ")}
                            </span>
                          )}
                          {leadId && (
                            <button
                              type="button"
                              disabled={Boolean(deletingId)}
                              onClick={() => {
                                setDeleteError("");
                                setLeadToDelete(lead);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                        <span>
                          Lead generator:{" "}
                          <strong className="text-slate-800">
                            {lead.leadGeneratorId?.name ||
                              lead.leadGenerator?.name ||
                              lead.employee?.name ||
                              (leadGeneratorFilter
                                ? selectedEmployee?.name
                                : "") ||
                              "—"}
                          </strong>
                        </span>
                        <span>
                          Task date:{" "}
                          {formatDate(lead.taskDate || getLeadDate(lead))}
                        </span>
                        <span>
                          Uploaded:{" "}
                          {formatDateTime(lead.createdAt || lead.submittedAt)}
                        </span>
                        {lead.source && <span>Source: {lead.source}</span>}
                      </div>

                      {status === "approved" &&
                        (lead.meetingStatusUpdatedBy?.name ||
                          lead.meetingStatusUpdatedAt) && (
                          <p className="text-xs text-slate-500">
                            Meeting status updated
                            {lead.meetingStatusUpdatedBy?.name
                              ? ` by ${lead.meetingStatusUpdatedBy.name}`
                              : ""}
                            {lead.meetingStatusUpdatedAt
                              ? ` · ${formatDateTime(lead.meetingStatusUpdatedAt)}`
                              : ""}
                          </p>
                        )}

                      {(lead.rateAtSubmission !== undefined ||
                        lead.incentiveAmount !== undefined) && (
                        <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl bg-indigo-50/60 px-3 py-2.5 text-xs text-slate-600">
                          {lead.rateAtSubmission !== undefined && (
                            <span>
                              Rate at submission:{" "}
                              <strong className="text-indigo-700">
                                {formatMoney(lead.rateAtSubmission)}
                              </strong>
                            </span>
                          )}
                          {lead.incentiveAmount !== undefined && (
                            <span>
                              Lead incentive:{" "}
                              <strong className="text-emerald-700">
                                {formatMoney(lead.incentiveAmount)}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      {description && (
                        <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                          {description}
                        </p>
                      )}

                      {screenshotUrl && (
                        <a
                          href={screenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-fit max-w-full"
                        >
                          <img
                            src={screenshotUrl}
                            alt={`Screenshot for ${title}`}
                            className="max-h-96 max-w-full rounded-xl border border-slate-200 object-contain"
                          />
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800">
                            Open full screenshot
                            <ExternalLink className="h-3.5 w-3.5" />
                          </span>
                        </a>
                      )}

                      {meetingStatusScreenshotUrl && (
                        <a
                          href={meetingStatusScreenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                        >
                          Open meeting status screenshot
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}

                      {lead.reviewComment && (
                        <p className="rounded-xl border border-slate-100 p-3 text-xs text-slate-600">
                          Review comment: {lead.reviewComment}
                        </p>
                      )}

                      {status === "pending" && leadId && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                          <input
                            value={comments[leadId] || ""}
                            onChange={(event) =>
                              setComments((previous) => ({
                                ...previous,
                                [leadId]: event.target.value,
                              }))
                            }
                            placeholder="Optional review comment"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            disabled={reviewingId === leadId}
                            onClick={() => handleReview(lead, "approved")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {reviewingId === leadId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === leadId}
                            onClick={() => handleReview(lead, "rejected")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            {reviewingId === leadId ? (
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
        isOpen={Boolean(leadToDelete)}
        title="Permanently delete lead submission?"
        message={`"${leadToDelete?.title || "This lead"}" will be permanently deleted regardless of review status. If it is approved, it will be removed from earnings, approved count, and productivity.`}
        confirmText="Delete submission"
        isLoading={Boolean(deletingId)}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deletingId) {
            setLeadToDelete(null);
            setDeleteError("");
          }
        }}
      />
    </div>
  );
};

export default TlLeadGenerators;
