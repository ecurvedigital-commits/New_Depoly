import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Loader2,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  getAdminLeadGenerators,
  getAdminApprovedLeadGenerators,
  updateAdminLeadGeneratorRate,
} from "../../service/api/leadGenerator";

const getApprovedLeads = (response) => {
  const leads =
    response?.leads ||
    response?.data?.leads ||
    response?.data?.data?.leads;
  if (!Array.isArray(leads)) {
    throw new Error("The approved leads response was invalid.");
  }
  return leads;
};

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000)
    .toISOString()
    .slice(0, 10);
};

const getLocalMonth = () => getLocalDate().slice(0, 7);

const formatDate = (value) => {
  if (!value) return "—";
  const dateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = dateOnly ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(!dateOnly ? { hour: "numeric", minute: "2-digit" } : {}),
  });
};

const getLeadGeneratorList = (response) => {
  const list =
    response?.leadGenerators ||
    response?.data?.leadGenerators ||
    response?.data?.data?.leadGenerators ||
    response?.users ||
    response?.data?.users ||
    response?.data?.data?.users ||
    (Array.isArray(response?.data) ? response.data : null);
  if (!Array.isArray(list)) {
    throw new Error("The lead generators response was invalid.");
  }
  return list;
};

const getId = (leadGenerator) =>
  leadGenerator?._id || leadGenerator?.id || "";

const formatMoney = (value) => {
  if (value === undefined || value === null || value === "") {
    return "Not set";
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const isValidRate = (value) =>
  /^\d+(\.\d{1,2})?$/.test(String(value).trim()) && Number(value) > 0;

const AdminLeadGenerators = () => {
  const navigate = useNavigate();
  const [leadGenerators, setLeadGenerators] = useState([]);
  const [rateDrafts, setRateDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [approvedLeads, setApprovedLeads] = useState([]);
  const [approvedDate, setApprovedDate] = useState(getLocalDate);
  const [approvedView, setApprovedView] = useState("date");
  const [approvedMonth, setApprovedMonth] = useState(getLocalMonth);
  const [meetingStatusFilter, setMeetingStatusFilter] = useState("");
  const [approvedLeadsLoading, setApprovedLeadsLoading] = useState(true);
  const [approvedLeadsError, setApprovedLeadsError] = useState("");

  useEffect(() => {
    let active = true;
    const loadApprovedLeads = async () => {
      try {
        setApprovedLeadsLoading(true);
        setApprovedLeadsError("");
        const selectedPeriod =
          approvedView === "month" ? approvedMonth : approvedDate;
        if (!selectedPeriod) {
          throw new Error(
            `Select a ${approvedView === "month" ? "month" : "date"} to view approved leads.`,
          );
        }
        const filters = {
          ...(approvedView === "month"
            ? { month: approvedMonth }
            : { date: approvedDate }),
          meetingStatus: meetingStatusFilter,
        };
        const response = await getAdminApprovedLeadGenerators(filters);
        if (response?.success === false) {
          throw new Error(response?.message || "Failed to load approved leads.");
        }
        const list = getApprovedLeads(response);
        if (active) setApprovedLeads(list);
      } catch (error) {
        if (!active) return;
        setApprovedLeads([]);
        setApprovedLeadsError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load approved leads.",
        );
      } finally {
        if (active) setApprovedLeadsLoading(false);
      }
    };

    loadApprovedLeads();
    return () => {
      active = false;
    };
  }, [approvedDate, approvedMonth, approvedView, meetingStatusFilter]);

  const loadLeadGenerators = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setErrorMessage("");
      const response = await getAdminLeadGenerators();
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to load lead generators.",
        );
      }
      setLeadGenerators(getLeadGeneratorList(response));
      setRateDrafts({});
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load lead generators.",
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    let isCurrentRequest = true;

    getAdminLeadGenerators()
      .then((response) => {
        if (!isCurrentRequest) return;
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load lead generators.",
          );
        }
        setLeadGenerators(getLeadGeneratorList(response));
        setRateDrafts({});
        setErrorMessage("");
      })
      .catch((error) => {
        if (!isCurrentRequest) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Failed to load lead generators.",
        );
      })
      .finally(() => {
        if (isCurrentRequest) setLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, []);

  const handleSaveRate = async (leadGenerator) => {
    const leadGeneratorId = getId(leadGenerator);
    const rateValue =
      rateDrafts[leadGeneratorId] ?? leadGenerator.perLeadRate ?? "";

    if (!leadGeneratorId) {
      setErrorMessage("This lead generator does not have a valid ID.");
      return;
    }
    if (!isValidRate(rateValue)) {
      setErrorMessage(
        "Enter a positive per-lead rate with no more than 2 decimal places.",
      );
      return;
    }

    try {
      setSavingId(leadGeneratorId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateAdminLeadGeneratorRate(
        leadGeneratorId,
        Number(rateValue),
      );
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update per-lead rate.");
      }

      const savedLeadGenerator =
        response?.data?.leadGenerator ||
        response?.data?.data?.leadGenerator ||
        response?.leadGenerator;
      const savedRate =
        savedLeadGenerator?.perLeadRate ??
        response?.data?.perLeadRate ??
        response?.data?.data?.perLeadRate ??
        response?.perLeadRate ??
        Number(rateValue);
      const updatedAdmin =
        savedLeadGenerator?.rateSetBy ||
        response?.data?.admin ||
        response?.data?.data?.admin ||
        response?.admin;
      setLeadGenerators((previous) =>
        previous.map((item) =>
          getId(item) === leadGeneratorId
            ? {
                ...item,
                perLeadRate: savedRate,
                ...(updatedAdmin ? { rateSetBy: updatedAdmin } : {}),
              }
            : item,
        ),
      );
      setRateDrafts((previous) => ({
        ...previous,
        [leadGeneratorId]: String(savedRate),
      }));
      setSuccessMessage(
        response.message || "Lead Generator per-lead rate updated successfully.",
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update per-lead rate.",
      );
    } finally {
      setSavingId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="admin" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Lead Generators" role="admin" />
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
                  <CalendarDays className="h-5 w-5 text-indigo-600" />
                  Approved leads
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Trainer-approved leads and their latest meeting status.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    View by
                  </span>
                  <div className="flex rounded-xl border border-slate-200 p-1">
                    <button
                      type="button"
                      onClick={() => setApprovedView("date")}
                      aria-pressed={approvedView === "date"}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                        approvedView === "date"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Date
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovedMonth((current) => current || getLocalMonth());
                        setApprovedView("month");
                      }}
                      aria-pressed={approvedView === "month"}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                        approvedView === "month"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Month
                    </button>
                  </div>
                </div>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    {approvedView === "month" ? "Month" : "Date"}
                  </span>
                  {approvedView === "month" ? (
                    <input
                      type="month"
                      required
                      value={approvedMonth}
                      onChange={(event) =>
                        setApprovedMonth(event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  ) : (
                    <input
                      type="date"
                      required
                      value={approvedDate}
                      onChange={(event) => setApprovedDate(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  )}
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Meeting status
                  </span>
                  <select
                    value={meetingStatusFilter}
                    onChange={(event) =>
                      setMeetingStatusFilter(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="in_discussion">In discussion</option>
                    <option value="rejected">Rejected</option>
                    <option value="successful">Successful</option>
                  </select>
                </label>
              </div>
            </div>

            {approvedLeadsError ? (
              <p role="alert" className="p-6 text-sm text-rose-700">
                {approvedLeadsError}
              </p>
            ) : approvedLeadsLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Loading approved leads...
              </div>
            ) : approvedLeads.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                No approved leads found for this filter.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {approvedLeads.map((lead, index) => {
                  const leadId = lead._id || lead.id || index;
                  const meetingScreenshotUrl =
                    lead.meetingStatusScreenshotUrl;
                  const submissionScreenshotUrl = lead.screenshotUrl;
                  const generator = lead.leadGeneratorId;
                  const leadDescription =
                    lead.description || lead.notes || lead.details || "";
                  return (
                    <article
                      key={leadId}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900">
                            {lead.title ||
                              lead.leadName ||
                              lead.name ||
                              "Approved lead"}
                          </h3>
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              Lead Generator: {generator?.name || "Unknown"}
                            </span>
                            {generator?.email && <span>{generator.email}</span>}
                            {generator?.phone && <span>{generator.phone}</span>}
                            <span>Lead date: {formatDate(lead.taskDate)}</span>
                            {lead.createdAt && (
                              <span>Submitted: {formatDate(lead.createdAt)}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold capitalize text-emerald-700">
                            Trainer: {lead.status || "approved"}
                          </span>
                          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold capitalize text-indigo-700">
                            Meeting:{" "}
                            {String(lead.meetingStatus || "pending").replace(
                              "_",
                              " ",
                            )}
                          </span>
                        </div>
                      </div>

                      {leadDescription && (
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Lead details
                          </p>
                          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                            {leadDescription}
                          </p>
                        </div>
                      )}

                      {(lead.rateAtSubmission !== undefined ||
                        lead.incentiveAmount !== undefined) && (
                        <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl bg-indigo-50/60 px-4 py-3 text-xs text-slate-600">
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
                              Incentive:{" "}
                              <strong className="text-emerald-700">
                                {formatMoney(lead.incentiveAmount)}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      {(lead.meetingStatusUpdatedBy ||
                        lead.meetingStatusUpdatedAt) && (
                        <div className="rounded-xl border border-slate-100 px-4 py-3 text-xs text-slate-600">
                          <p className="font-semibold text-slate-700">
                            Meeting status update
                          </p>
                          <p className="mt-1">
                            {lead.meetingStatusUpdatedBy?.name || "Coordinator"}
                            {lead.meetingStatusUpdatedBy?.email
                              ? ` · ${lead.meetingStatusUpdatedBy.email}`
                              : ""}
                            {lead.meetingStatusUpdatedBy?.role
                              ? ` · ${lead.meetingStatusUpdatedBy.role}`
                              : ""}
                          </p>
                          {lead.meetingStatusUpdatedAt && (
                            <p className="mt-1 text-slate-500">
                              Updated: {formatDate(lead.meetingStatusUpdatedAt)}
                            </p>
                          )}
                        </div>
                      )}

                      {(submissionScreenshotUrl || meetingScreenshotUrl) && (
                        <div className="grid gap-4 md:grid-cols-2">
                          {submissionScreenshotUrl && (
                            <a
                              href={submissionScreenshotUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-xl border border-slate-200 p-3"
                            >
                              <p className="mb-2 text-xs font-semibold text-slate-600">
                                Lead submission image
                              </p>
                              <img
                                src={submissionScreenshotUrl}
                                alt={`Lead submission proof for ${lead.title || lead.name || "approved lead"}`}
                                className="max-h-80 w-full rounded-lg object-contain"
                              />
                              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                                Open full image
                                <ExternalLink className="h-3.5 w-3.5" />
                              </span>
                            </a>
                          )}
                          {meetingScreenshotUrl && (
                            <a
                              href={meetingScreenshotUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-xl border border-slate-200 p-3"
                            >
                              <p className="mb-2 text-xs font-semibold text-slate-600">
                                Meeting status image
                              </p>
                              <img
                                src={meetingScreenshotUrl}
                                alt={`Meeting status proof for ${lead.title || lead.name || "approved lead"}`}
                                className="max-h-80 w-full rounded-lg object-contain"
                              />
                              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                                Open full image
                                <ExternalLink className="h-3.5 w-3.5" />
                              </span>
                            </a>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Users className="h-5 w-5 text-indigo-600" />
                  Lead Generator rates
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  View lead generators and set their earning per approved lead.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => loadLeadGenerators()}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/create-profile")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Create account
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Loading lead generators...
              </div>
            ) : leadGenerators.length === 0 ? (
              <div className="p-12 text-center">
                <Users className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                <p className="text-sm font-semibold text-slate-700">
                  No lead generators found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create a Lead Generator account to manage its per-lead rate.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {leadGenerators.map((leadGenerator, index) => {
                  const leadGeneratorId = getId(leadGenerator);
                  const rateValue =
                    rateDrafts[leadGeneratorId] ??
                    (leadGenerator.perLeadRate === undefined
                      ? ""
                      : String(leadGenerator.perLeadRate));
                  const rateSetBy = leadGenerator.rateSetBy;

                  return (
                    <article
                      key={leadGeneratorId || index}
                      className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between sm:p-6"
                    >
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-bold text-slate-900">
                          {leadGenerator.name || "Lead Generator"}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          {leadGenerator.email && <span>{leadGenerator.email}</span>}
                          {leadGenerator.phone && <span>{leadGenerator.phone}</span>}
                          {leadGenerator.designation && (
                            <span>{leadGenerator.designation}</span>
                          )}
                          {leadGenerator.department && (
                            <span>{leadGenerator.department}</span>
                          )}
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500">
                          Rate set by:{" "}
                          <span className="font-semibold text-slate-700">
                            {rateSetBy?.name ||
                              rateSetBy?.email ||
                              "Not set"}
                          </span>
                          {rateSetBy?.email && rateSetBy?.name
                            ? ` · ${rateSetBy.email}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <div className="min-w-36 rounded-xl bg-slate-50 px-4 py-2.5">
                          <p className="text-[10px] font-semibold text-slate-500">
                            Current rate
                          </p>
                          <p className="mt-1 text-sm font-bold text-indigo-700">
                            {formatMoney(leadGenerator.perLeadRate)}
                          </p>
                        </div>
                        <label className="space-y-1">
                          <span className="block text-[10px] font-semibold text-slate-500">
                            Per-lead rate (INR)
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={rateValue}
                            onChange={(event) =>
                              setRateDrafts((previous) => ({
                                ...previous,
                                [leadGeneratorId]: event.target.value,
                              }))
                            }
                            aria-label={`Per-lead rate for ${leadGenerator.name || "lead generator"}`}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 sm:w-40"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={savingId === leadGeneratorId}
                          onClick={() => handleSaveRate(leadGenerator)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {savingId === leadGeneratorId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <DollarSign className="h-4 w-4" />
                          )}
                          Save rate
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default AdminLeadGenerators;
