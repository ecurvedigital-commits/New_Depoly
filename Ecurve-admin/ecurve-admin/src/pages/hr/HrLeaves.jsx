import { useState, useEffect, useCallback } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { CheckCircle, XCircle, CalendarDays, Loader2 } from "lucide-react";
import {
  getAllLeaves,
  updateLeaveStatus,
} from "../../service/api/leaveService";

const HrLeaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [decisionType, setDecisionType] = useState("");
  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchLeaves = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllLeaves(activeFilter);
      if (data?.leaves) {
        setLeaves(data.leaves);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const openActionModal = (leave, status) => {
    setSelectedLeave(leave);
    setDecisionType(status);
    setRemarks(
      status === "approved"
        ? "Approved. Take care and get well soon."
        : "Rejected due to urgent project deadline.",
    );
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedLeave || !decisionType) return;

    try {
      setActionLoading(true);
      const data = await updateLeaveStatus(
        selectedLeave._id,
        decisionType,
        remarks,
      );

      if (data?.success) {
        setLeaves((prev) =>
          prev.map((item) =>
            item._id === selectedLeave._id
              ? { ...item, status: decisionType, reviewRemarks: remarks }
              : item,
          ),
        );
        setSelectedLeave(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  };

  const calculateDays = (start, end) => {
    if (!start || !end) return 1;
    const diffTime = Math.abs(new Date(end) - new Date(start));
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="hr" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Leave Approvals Portal" role="hr" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm">
              <span className="text-xs text-slate-400 font-medium">
                Pending Requests
              </span>
              <h3 className="text-2xl font-bold text-amber-500 font-mono mt-1">
                {leaves.filter((l) => l.status === "pending").length}
              </h3>
            </div>
            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm">
              <span className="text-xs text-slate-400 font-medium">
                Approved Leaves
              </span>
              <h3 className="text-2xl font-bold text-emerald-600 font-mono mt-1">
                {leaves.filter((l) => l.status === "approved").length}
              </h3>
            </div>
            <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm">
              <span className="text-xs text-slate-400 font-medium">
                Rejected Leaves
              </span>
              <h3 className="text-2xl font-bold text-rose-500 font-mono mt-1">
                {leaves.filter((l) => l.status === "rejected").length}
              </h3>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              {[
                { label: "All", value: "all" },
                { label: "Pending", value: "pending" },
                { label: "Approved", value: "approved" },
                { label: "Rejected", value: "rejected" },
              ].map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveFilter(tab.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeFilter === tab.value
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
            {loading ? (
              <div className="py-12 flex justify-center items-center gap-2 text-slate-400 text-xs">
                <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
                <span>Loading leave records...</span>
              </div>
            ) : leaves.length === 0 ? (
              <p className="text-center text-slate-400 text-xs py-8">
                No leave requests found.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {leaves.map((req) => {
                  const emp = req.employeeId || {};
                  const days = calculateDays(req.startDate, req.endDate);

                  return (
                    <div
                      key={req._id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        {emp.profilePhoto ? (
                          <img
                            src={emp.profilePhoto}
                            alt=""
                            className="h-9 w-9 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-xl bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {(emp.name || "E").slice(0, 2).toUpperCase()}
                          </div>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-sm">
                              {emp.name || "Employee"}
                            </span>
                            {emp.designation && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-semibold">
                                {emp.designation}
                              </span>
                            )}
                            <span className="text-[10px] bg-sky-50 text-sky-600 px-2 py-0.5 rounded-md font-bold">
                              {req.leaveType}
                            </span>
                          </div>

                          <p className="text-xs text-slate-500 flex items-center gap-2">
                            <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              {formatDate(req.startDate)} -{" "}
                              {formatDate(req.endDate)} ({days} Day
                              {days > 1 ? "s" : ""})
                            </span>
                          </p>

                          <p className="text-xs italic text-slate-500">
                            "{req.reason}"
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {req.status === "pending" ? (
                          <>
                            <button
                              onClick={() => openActionModal(req, "approved")}
                              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-600 font-bold text-xs rounded-xl border border-emerald-100 hover:bg-emerald-100 transition cursor-pointer"
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => openActionModal(req, "rejected")}
                              className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 text-rose-600 font-bold text-xs rounded-xl border border-rose-100 hover:bg-rose-100 transition cursor-pointer"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Reject</span>
                            </button>
                          </>
                        ) : (
                          <span
                            className={`text-xs font-bold px-3 py-1.5 rounded-xl border uppercase ${
                              req.status === "approved"
                                ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                                : "bg-rose-50 text-rose-600 border-rose-100"
                            }`}
                          >
                            {req.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selectedLeave && (
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white border border-slate-100 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 capitalize">
                    {decisionType} Leave
                  </h3>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                      decisionType === "approved"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {decisionType}
                  </span>
                </div>

                <form
                  onSubmit={handleUpdateStatus}
                  className="space-y-4 text-xs"
                >
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Remarks
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Add reason or remark..."
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setSelectedLeave(null)}
                      className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className={`flex items-center gap-1.5 px-4 py-2 text-white font-bold rounded-xl transition cursor-pointer ${
                        decisionType === "approved"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      {actionLoading && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Confirm</span>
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

export default HrLeaves;
