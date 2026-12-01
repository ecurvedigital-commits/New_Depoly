import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  Users,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  getApprovedLeadTasks,
  updateApprovedLeadMeetingStatus,
} from "../../service/api/meetingCoordinator";

const getLeads = (response) =>
  response?.leads ||
  response?.approvedLeads ||
  response?.data?.leads ||
  response?.data?.approvedLeads ||
  response?.data?.data?.leads ||
  (Array.isArray(response?.data) ? response.data : []);

const getLeadId = (lead) => lead?._id || lead?.id || lead?.taskId || "";

const getLeadStatus = (lead) =>
  String(lead?.meetingStatus || "pending").toLowerCase();

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const MeetingCoordinatorDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [meetingStatus, setMeetingStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [draftStatus, setDraftStatus] = useState({});
  const [draftFiles, setDraftFiles] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadLeads = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const response = await getApprovedLeadTasks({
        month,
        meetingStatus,
      });
      if (response?.success === false) {
        throw new Error(response?.message || "Failed to load approved leads.");
      }
      setLeads(getLeads(response));
    } catch (error) {
      setLeads([]);
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load approved leads.",
      );
    } finally {
      setLoading(false);
    }
  }, [month, meetingStatus]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadLeads();
    });
    return () => {
      active = false;
    };
  }, [loadLeads]);

  const handleUpdate = async (lead) => {
    const leadId = getLeadId(lead);
    const nextStatus = draftStatus[leadId] || getLeadStatus(lead);
    if (!leadId) {
      setErrorMessage("This approved lead does not have a valid ID.");
      return;
    }

    try {
      setUpdatingId(leadId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateApprovedLeadMeetingStatus(
        leadId,
        nextStatus,
        draftFiles[leadId],
      );
      if (response?.success === false) {
        throw new Error(response?.message || "Failed to update meeting status.");
      }

      const updated =
        response?.data?.lead ||
        response?.data?.data ||
        response?.data ||
        {};
      setLeads((previous) =>
        previous.map((item) =>
          getLeadId(item) === leadId
            ? { ...item, ...updated, meetingStatus: updated.meetingStatus || nextStatus }
            : item,
        ),
      );
      setDraftFiles((previous) => ({ ...previous, [leadId]: undefined }));
      setSuccessMessage(
        response?.message || "Lead meeting status updated successfully.",
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update meeting status.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="meeting_coordinator" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Approved Leads" role="meeting_coordinator" />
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
                  <Users className="h-5 w-5 text-indigo-600" />
                  Trainer-approved leads
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Update meeting progress and upload an optional screenshot.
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
                    Meeting status
                  </span>
                  <select
                    value={meetingStatus}
                    onChange={(event) => setMeetingStatus(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">All statuses</option>
                    <option value="in_discussion">In discussion</option>
                    <option value="rejected">Rejected</option>
                    <option value="successful">Successful</option>
                  </select>
                </label>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading approved leads...
              </div>
            ) : leads.length === 0 ? (
              <p className="p-12 text-center text-sm text-slate-500">
                No trainer-approved leads found.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {leads.map((lead, index) => {
                  const leadId = getLeadId(lead);
                  const status = draftStatus[leadId] || getLeadStatus(lead);
                  const title =
                    lead.leadName ||
                    lead.name ||
                    lead.companyName ||
                    "Approved lead";
                  return (
                    <article
                      key={leadId || index}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {[lead.email, lead.phone, lead.companyName]
                              .filter(Boolean)
                              .join(" · ") || "No contact details"}
                          </p>
                        </div>
                        <span className="w-fit rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold capitalize text-indigo-700">
                          {status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-5 text-xs text-slate-600">
                        <span>Lead date: {formatDate(lead.taskDate || lead.leadDate || lead.createdAt)}</span>
                        {lead.reviewComment && (
                          <span>Trainer comment: {lead.reviewComment}</span>
                        )}
                      </div>

                      {(lead.meetingStatusScreenshotUrl || lead.screenshotUrl) && (
                        <a
                          href={lead.meetingStatusScreenshotUrl || lead.screenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-fit text-xs font-semibold text-indigo-700"
                        >
                          Open meeting screenshot
                        </a>
                      )}

                      <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[180px_1fr_auto] sm:items-end">
                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-500">
                            Meeting status
                          </span>
                          <select
                            value={status}
                            onChange={(event) =>
                              setDraftStatus((previous) => ({
                                ...previous,
                                [leadId]: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                          >
                            <option value="in_discussion">In discussion</option>
                            <option value="rejected">Rejected</option>
                            <option value="successful">Successful</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-500">
                            Optional screenshot
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(event) =>
                              setDraftFiles((previous) => ({
                                ...previous,
                                [leadId]: event.target.files?.[0],
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={updatingId === leadId}
                          onClick={() => handleUpdate(lead)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {updatingId === leadId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          Update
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

export default MeetingCoordinatorDashboard;
