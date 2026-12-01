import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle,
  Clock3,
  FileClock,
  Loader2,
  XCircle,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
  getEmployeeLeaveSummary,
  getLeaveEmployees,
} from "../service/api/leaveService";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const statusStyles = {
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

const EmployeeLeaveSummary = () => {
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);
  const [summaryData, setSummaryData] = useState(null);
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    const fetchEmployees = async () => {
      try {
        const response = await getLeaveEmployees();
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load employees.");
        }

        const employeeList = Array.isArray(response.employees)
          ? response.employees
          : [];
        if (active) {
          setEmployees(employeeList);
          setEmployeeId(employeeList[0]?._id || "");
          if (employeeList.length === 0) setSummaryLoading(false);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load employees.",
          );
          setSummaryLoading(false);
        }
      } finally {
        if (active) setEmployeesLoading(false);
      }
    };

    fetchEmployees();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!employeeId) return undefined;

    let active = true;
    const fetchSummary = async () => {
      try {
        setErrorMessage("");
        const response = await getEmployeeLeaveSummary(employeeId, month);
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load employee leave summary.",
          );
        }
        if (active) setSummaryData(response);
      } catch (error) {
        if (active) {
          setSummaryData(null);
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load employee leave summary.",
          );
        }
      } finally {
        if (active) setSummaryLoading(false);
      }
    };

    fetchSummary();
    return () => {
      active = false;
    };
  }, [employeeId, month]);

  const handleEmployeeChange = (event) => {
    setEmployeeId(event.target.value);
    setSummaryData(null);
    setSummaryLoading(true);
  };

  const handleMonthChange = (event) => {
    setMonth(event.target.value);
    setSummaryData(null);
    setSummaryLoading(true);
  };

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

  const metrics = summaryData?.summary;
  const summaryCards = [
    {
      label: "Total Requests",
      value: metrics?.totalRequests ?? 0,
      days: metrics?.totalDays ?? 0,
      icon: FileClock,
      style: "text-slate-700 bg-slate-100",
    },
    {
      label: "Approved",
      value: metrics?.approvedRequests ?? 0,
      days: metrics?.approvedDays ?? 0,
      icon: CheckCircle,
      style: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Pending",
      value: metrics?.pendingRequests ?? 0,
      days: metrics?.pendingDays ?? 0,
      icon: Clock3,
      style: "text-amber-700 bg-amber-50",
    },
    {
      label: "Rejected",
      value: metrics?.rejectedRequests ?? 0,
      days: metrics?.rejectedDays ?? 0,
      icon: XCircle,
      style: "text-rose-700 bg-rose-50",
    },
  ];

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Employee Leave Summary" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <section className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Monthly employee leave report
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                View leave requests, days, reasons, and decisions by month.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Employee
                </span>
                <select
                  value={employeeId}
                  onChange={handleEmployeeChange}
                  disabled={employeesLoading || employees.length === 0}
                  className="min-w-52 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {employees.length === 0 && (
                    <option value="">No employees available</option>
                  )}
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name}
                      {employee.email ? ` · ${employee.email}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Month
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

          {summaryLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-100 bg-white py-16 text-xs text-slate-400 shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              Loading leave summary...
            </div>
          ) : summaryData ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {card.label}
                        </span>
                        <span className={`rounded-xl p-2 ${card.style}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-slate-900">
                          {card.value}
                        </span>
                        <span className="text-xs text-slate-400">
                          request{card.value === 1 ? "" : "s"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {card.days} leave day{card.days === 1 ? "" : "s"}
                      </p>
                    </div>
                  );
                })}
              </div>

              <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Leave requests
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {summaryData.employee?.name || "Selected employee"} ·{" "}
                      {summaryData.month || month}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {summaryData.leaves?.length || 0} records
                  </span>
                </div>

                {!summaryData.leaves?.length ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    No leave requests for this month.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {summaryData.leaves.map((leave, index) => {
                      const status = (leave.status || "pending").toLowerCase();
                      return (
                        <article
                          key={`${leave.startDate}-${leave.leaveType}-${index}`}
                          className="rounded-2xl border border-slate-100 p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-slate-800">
                                  {leave.leaveType || "Leave"}
                                </h4>
                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${
                                    statusStyles[status] ||
                                    statusStyles.pending
                                  }`}
                                >
                                  {status}
                                </span>
                              </div>
                              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                                {formatDate(leave.startDate)} -{" "}
                                {formatDate(leave.endDate)}
                              </p>
                              <p className="text-xs text-slate-600">
                                {leave.reason || "No reason provided."}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                              {leave.daysInMonth ?? 0} day
                              {leave.daysInMonth === 1 ? "" : "s"}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : (
            !errorMessage && (
              <div className="rounded-3xl border border-slate-100 bg-white py-12 text-center text-xs text-slate-400 shadow-sm">
                Select an employee to view their leave summary.
              </div>
            )
          )}
        </main>
      </div>
    </div>
  );
};

export default EmployeeLeaveSummary;
