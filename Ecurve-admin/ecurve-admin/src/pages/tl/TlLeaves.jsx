import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  CheckCircle,
  XCircle,
  CalendarDays,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  getAllLeaves,
  updateLeaveStatus,
} from "../../service/api/leaveService";

const TlLeaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [decisionType, setDecisionType] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    const fetchPendingLeaves = async () => {
      try {
        const response = await getAllLeaves("pending");
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load pending leave requests.",
          );
        }
        if (active) {
          setLeaves(Array.isArray(response.leaves) ? response.leaves : []);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load pending leave requests.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchPendingLeaves();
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

  const calculateDays = (startDate, endDate) => {
    if (!startDate || !endDate) return 1;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
    return Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
    );
  };

  const openActionModal = (leave, status) => {
    setSelectedLeave(leave);
    setDecisionType(status);
    setRemarks(status === "approved" ? "Approved" : "Rejected");
    setErrorMessage("");
  };

  const handleUpdateStatus = async (event) => {
    event.preventDefault();
    if (!selectedLeave || !decisionType) return;

    try {
      setActionLoading(true);
      setErrorMessage("");
      const response = await updateLeaveStatus(
        selectedLeave._id,
        decisionType,
        remarks,
      );
      if (!response?.success) {
        setErrorMessage(response?.message || "Failed to update leave status.");
        return;
      }

      setLeaves((previous) =>
        previous.filter((leave) => leave._id !== selectedLeave._id),
      );
      setSuccessMessage(
        response.message ||
          `Leave request ${decisionType === "approved" ? "approved" : "rejected"}.`,
      );
      setSelectedLeave(null);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to update leave status.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Leave Approvals" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMessage && !selectedLeave && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              <CheckCircle className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-4">
              Pending Leave Applications
            </h3>
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                Loading pending leave requests...
              </div>
            ) : leaves.length === 0 && !errorMessage ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No pending leave requests.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {leaves.map((request) => {
                  const employee = request.employeeId || {};
                  const days = calculateDays(
                    request.startDate,
                    request.endDate,
                  );

                  return (
                    <div
                      key={request._id}
                      className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-800">
                            {employee.name || "Employee"}
                          </span>
                          {employee.designation && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {employee.designation}
                            </span>
                          )}
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                            {request.leaveType}
                          </span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-slate-500">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(request.startDate)} -{" "}
                          {formatDate(request.endDate)} ({days} day
                          {days === 1 ? "" : "s"})
                        </p>
                        {request.reason && (
                          <p className="text-xs italic text-slate-500">
                            “{request.reason}”
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() =>
                            openActionModal(request, "approved")
                          }
                          className="flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2 font-bold text-emerald-600 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() =>
                            openActionModal(request, "rejected")
                          }
                          className="flex cursor-pointer items-center gap-1 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-2 font-bold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selectedLeave && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
              <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold capitalize text-slate-900">
                    {decisionType} Leave
                  </h3>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                      decisionType === "approved"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {decisionType}
                  </span>
                </div>

                <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
                  {errorMessage && (
                    <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 font-semibold text-rose-700">
                      {errorMessage}
                    </p>
                  )}
                  <div>
                    <label
                      htmlFor="leave-remarks"
                      className="mb-1 block font-bold text-slate-700"
                    >
                      Remarks
                    </label>
                    <textarea
                      id="leave-remarks"
                      rows={3}
                      required
                      value={remarks}
                      onChange={(event) => setRemarks(event.target.value)}
                      placeholder="Add a remark for this decision"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setSelectedLeave(null)}
                      className="cursor-pointer rounded-xl bg-slate-100 px-4 py-2 font-bold text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading || !remarks.trim()}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        decisionType === "approved"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      {actionLoading && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Confirm
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TlLeaves;
