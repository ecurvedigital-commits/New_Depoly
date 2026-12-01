import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Loader2,
  Receipt,
  Wallet,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { getAdminExpenses } from "../../service/api/expense";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const getExpenseRows = (response) =>
  [
    response?.expenses,
    response?.data?.expenses,
    response?.records,
    response?.data?.records,
    response?.data,
  ].find(Array.isArray) || [];

const getExpenseTotals = (response) =>
  response?.totals ||
  response?.data?.totals ||
  response?.summary ||
  response?.data?.summary ||
  response ||
  {};

const getExpenseOwner = (expense) =>
  expense?.employee ||
  expense?.trainer ||
  expense?.user ||
  expense?.employeeId ||
  expense?.userId ||
  {};

const getReceiptUrl = (expense) =>
  expense?.receiptUrl || expense?.receipt || expense?.receiptImage || "";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleDateString("en-IN");
};

const ExpenseManagement = () => {
  const today = new Date();
  const [month, setMonth] = useState(String(today.getMonth() + 1));
  const [year, setYear] = useState(String(today.getFullYear()));
  const [expenses, setExpenses] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAdminExpenses(month, year);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load expenses.");
      }
      setExpenses(getExpenseRows(response));
      setTotals(getExpenseTotals(response));
    } catch (requestError) {
      setExpenses([]);
      setTotals({});
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load expenses.",
      );
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    Promise.resolve().then(fetchExpenses);
  }, [fetchExpenses]);

  const approvedTotal =
    totals.approved ??
    totals.approvedTotal ??
    totals.approvedAmount ??
    expenses
      .filter((expense) => String(expense.status).toLowerCase() === "approved")
      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const pendingTotal =
    totals.pending ??
    totals.pendingTotal ??
    totals.pendingAmount ??
    expenses
      .filter((expense) => String(expense.status).toLowerCase() === "pending")
      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role="admin" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Expense Management" role="admin" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          <section className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-black text-slate-900">
                Monthly Expenses
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Review employee and trainer expenses by month.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:w-80">
              <label className="space-y-1 text-xs font-bold text-slate-700">
                Month
                <select
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-sky-500"
                >
                  {MONTHS.map((label, index) => (
                    <option key={label} value={index + 1}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-700">
                Year
                <input
                  type="number"
                  min="2000"
                  max="2100"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-sky-500"
                />
              </label>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <article className="flex items-center justify-between rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  Approved total
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-800">
                  {formatCurrency(approvedTotal)}
                </p>
              </div>
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            </article>
            <article className="flex items-center justify-between rounded-3xl border border-amber-100 bg-amber-50 p-5">
              <div>
                <p className="text-xs font-semibold text-amber-700">
                  Pending total
                </p>
                <p className="mt-1 text-2xl font-black text-amber-800">
                  {formatCurrency(pendingTotal)}
                </p>
              </div>
              <Wallet className="h-6 w-6 text-amber-600" />
            </article>
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-extrabold text-slate-800">
                Expense records
              </h2>
              <span className="text-xs text-slate-500">
                {expenses.length} records
              </span>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                  Loading expenses...
                </div>
              ) : expenses.length === 0 ? (
                <p className="py-16 text-center text-xs text-slate-400">
                  No expenses found for {MONTHS[Number(month) - 1]} {year}.
                </p>
              ) : (
                <table className="w-full min-w-[850px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3">Employee / Trainer</th>
                      <th className="px-5 py-3">Item</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((expense, index) => {
                      const owner = getExpenseOwner(expense);
                      const status = String(expense.status || "pending");
                      const receiptUrl = getReceiptUrl(expense);
                      return (
                        <tr
                          key={expense._id || expense.id || index}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <p className="font-bold text-slate-800">
                              {owner.name || owner.fullName || "—"}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-500">
                              {owner.email || owner.role || ""}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {expense.item || expense.title || "—"}
                            </p>
                            {expense.description && (
                              <p className="mt-1 max-w-xs truncate text-[10px] text-slate-500">
                                {expense.description}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                              {formatDate(expense.expenseDate || expense.date)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-800">
                            {formatCurrency(expense.amount)}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold capitalize ${
                                status.toLowerCase() === "approved"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : status.toLowerCase() === "rejected"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {receiptUrl ? (
                              <a
                                href={receiptUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-sky-700 hover:text-sky-900"
                              >
                                {/\.(png|jpe?g|gif|webp)(\?|$)/i.test(receiptUrl) ? (
                                  <Receipt className="h-4 w-4" />
                                ) : (
                                  <FileText className="h-4 w-4" />
                                )}
                                View
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ExpenseManagement;
