import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  FileText,
  Loader2,
  Plus,
  Receipt,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  approveTrainerExpense,
  createTrainerExpense,
  deleteTrainerExpense,
  getTrainerExpenses,
  rejectTrainerExpense,
} from "../../service/api/expense";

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

const getRequests = (response) =>
  [
    response?.requests,
    response?.expenses,
    response?.data?.requests,
    response?.data?.expenses,
    response?.data,
  ].find(Array.isArray) || [];

const getReceiptUrl = (expense) =>
  expense?.receiptUrl || expense?.receipt || expense?.receiptImage || "";

const getExpenseOwner = (expense) =>
  expense?.employee ||
  expense?.user ||
  expense?.createdBy ||
  expense?.employeeId ||
  expense?.userId ||
  expense?.trainer ||
  expense?.trainerId ||
  {};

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

const getTodayDate = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

const TlExpenses = () => {
  const today = new Date();
  const [requests, setRequests] = useState([]);
  const [month, setMonth] = useState(String(today.getMonth() + 1));
  const [year, setYear] = useState(String(today.getFullYear()));
  const [statusFilter, setStatusFilter] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(getTodayDate);
  const [description, setDescription] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const formRef = useRef(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getTrainerExpenses({
        month,
        year,
        status: statusFilter,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load expense requests.");
      }
      setRequests(getRequests(response));
    } catch (requestError) {
      setRequests([]);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load expense requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [month, statusFilter, year]);

  useEffect(() => {
    Promise.resolve().then(fetchRequests);
  }, [fetchRequests]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const response = await createTrainerExpense({
        title: title.trim(),
        amount,
        expenseDate,
        description: description.trim(),
        receipt,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to submit expense.");
      }
      setSuccess(
        response?.message ||
          "Expense submitted and approved successfully.",
      );
      setTitle("");
      setAmount("");
      setExpenseDate(getTodayDate());
      setDescription("");
      setReceipt(null);
      formRef.current?.reset();
      await fetchRequests();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to submit expense.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (expenseId, status) => {
    if (!expenseId) return;
    setReviewingId(expenseId);
    setError("");
    setSuccess("");
    try {
      const response =
        status === "approved"
          ? await approveTrainerExpense(expenseId)
          : await rejectTrainerExpense(expenseId);
      if (response?.success === false) {
        throw new Error(response.message || `Unable to ${status} expense.`);
      }
      setSuccess(
        response?.message ||
          `Expense ${status === "approved" ? "approved" : "rejected"}.`,
      );
      await fetchRequests();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to ${status} expense.`,
      );
    } finally {
      setReviewingId("");
    }
  };

  const handleDelete = async () => {
    const expenseId = expenseToDelete?._id || expenseToDelete?.id;
    if (!expenseId) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await deleteTrainerExpense(expenseId);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to delete expense.");
      }
      setExpenseToDelete(null);
      setSuccess(response?.message || "Expense deleted successfully.");
      await fetchRequests();
    } catch (requestError) {
      setDeleteError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to delete expense.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Trainer Expenses" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-black text-slate-900">
                  Submit an expense
                </h1>
                <p className="text-xs text-slate-500">
                  Your own expense is approved automatically when submitted.
                </p>
              </div>
            </div>
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="grid gap-4 md:grid-cols-2"
            >
              <label className="space-y-1.5 text-xs font-bold text-slate-700">
                Expense title / item
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Training materials"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                />
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-700">
                Amount (INR)
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                />
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-700">
                Expense date
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(event) => setExpenseDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                />
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-700">
                Receipt (optional)
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => setReceipt(event.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-bold"
                />
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-700 md:col-span-2">
                Description (optional)
                <textarea
                  rows="3"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Add any useful details"
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                />
              </label>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Submit expense
                </button>
              </div>
            </form>
          </section>

          {(error || success) && (
            <p
              className={`flex items-center gap-2 rounded-2xl border p-4 text-xs font-semibold ${
                error
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {error ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <Check className="h-4 w-4 shrink-0" />
              )}
              {error || success}
            </p>
          )}

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Expenses
                </h2>
                <p className="mt-1 text-[11px] text-slate-500">
                  Review assigned employee requests and view your expenses.
                </p>
              </div>
            </div>
            <div className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-[1fr_1fr_1.2fr_auto] sm:items-end">
              <label className="space-y-1 text-xs font-bold text-slate-700">
                Month
                <select
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-700">
                Status
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
                >
                  <option value="">Pending + Approved</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <button
                type="button"
                onClick={fetchRequests}
                disabled={loading}
                aria-label="Refresh expenses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCw className="h-4 w-4" />
                )}
                Refresh
              </button>
            </div>
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Loading requests...
              </div>
            ) : requests.length === 0 ? (
              <p className="py-16 text-center text-xs text-slate-400">
                No expenses found for this month and filter.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {requests.map((expense, index) => {
                  const expenseId = expense._id || expense.id || "";
                  const status = String(expense.status || "pending").toLowerCase();
                  const receiptUrl = getReceiptUrl(expense);
                  const owner = getExpenseOwner(expense);
                  const isPending = status === "pending";
                  const canDelete = expense.canDelete === true;
                  return (
                    <article
                      key={expenseId || index}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">
                            {expense.item || expense.title || "Expense"}
                          </h3>
                          <span
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold capitalize ${
                              status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : status === "rejected"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        {(owner.name || owner.fullName || owner.email) && (
                          <p className="mt-1 text-[11px] font-medium text-slate-500">
                            {owner.name || owner.fullName || owner.email}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-600">
                          {formatCurrency(expense.amount)} ·{" "}
                          {formatDate(expense.expenseDate || expense.date)}
                        </p>
                        {expense.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {expense.description}
                          </p>
                        )}
                        {receiptUrl && (
                          <a
                            href={receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900"
                          >
                            {/\.(png|jpe?g|gif|webp)(\?|$)/i.test(receiptUrl) ? (
                              <Receipt className="h-3.5 w-3.5" />
                            ) : (
                              <FileText className="h-3.5 w-3.5" />
                            )}
                            View receipt
                          </a>
                        )}
                      </div>
                      {(isPending || canDelete) && (
                        <div className="flex shrink-0 flex-wrap gap-2">
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError("");
                                setExpenseToDelete(expense);
                              }}
                              disabled={Boolean(reviewingId) || deleting}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                          {isPending && (
                            <>
                          <button
                            type="button"
                            onClick={() => handleReview(expenseId, "approved")}
                            disabled={!expenseId || Boolean(reviewingId)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {reviewingId === expenseId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(expenseId, "rejected")}
                            disabled={!expenseId || Boolean(reviewingId)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            {reviewingId === expenseId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            Reject
                          </button>
                            </>
                          )}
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
        isOpen={Boolean(expenseToDelete)}
        title="Delete your expense?"
        message="This expense will be permanently removed. This action cannot be undone."
        confirmText="Delete expense"
        isLoading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setExpenseToDelete(null);
          setDeleteError("");
        }}
      />
    </div>
  );
};

export default TlExpenses;
