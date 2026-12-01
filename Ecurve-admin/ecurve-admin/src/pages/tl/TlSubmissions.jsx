import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  FileCheck2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import {
  getTrainerTaskSubmissions,
  reviewTrainerTaskSubmission,
} from "../../service/api/trainerService";

const TlSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [comments, setComments] = useState({});
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    const fetchSubmissions = async () => {
      try {
        const response = await getTrainerTaskSubmissions();
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load employee submissions.",
          );
        }
        if (active) setSubmissions(response.submissions || []);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load employee submissions.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchSubmissions();
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleReview = async (submission, status) => {
    try {
      setErrorMessage("");
      setSuccessMessage("");
      setReviewingId(submission.submissionId);
      const response = await reviewTrainerTaskSubmission(
        submission.submissionId,
        status,
        comments[submission.submissionId] ?? submission.reviewComment ?? "",
      );
      if (!response?.success) {
        setErrorMessage(response?.message || "Failed to review submission.");
        return;
      }

      setSubmissions((previous) =>
        previous.map((item) => {
          const isReviewedSubmission =
            item.submissionId === submission.submissionId;
          const isAcceptedTask =
            status === "Accepted" &&
            Boolean(submission.taskId) &&
            item.taskId === submission.taskId;
          if (!isReviewedSubmission && !isAcceptedTask) return item;

          return {
            ...item,
            ...(isReviewedSubmission ? response.submission || {} : {}),
            ...(isAcceptedTask ? { taskStatus: "Completed" } : {}),
            ...(isReviewedSubmission
              ? {
                  reviewStatus: status,
                  reviewComment:
                    response.submission?.reviewComment ??
                    comments[submission.submissionId] ??
                    item.reviewComment,
                  reviewedAt:
                    response.submission?.reviewedAt ||
                    new Date().toISOString(),
                }
              : {}),
          };
        }),
      );
      setSuccessMessage(response.message || `Submission ${status.toLowerCase()}.`);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Failed to review submission.",
      );
    } finally {
      setReviewingId(null);
    }
  };

  const statusStyles = {
    Pending: "border-amber-200 bg-amber-50 text-amber-700",
    Accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="trainer" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Employee Submissions" role="trainer" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  Employee Task Submissions
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Review employee work and accept or reject each submission.
                </p>
              </div>
              {!loading && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                  {submissions.length} total
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                Loading submissions...
              </div>
            ) : submissions.length === 0 ? (
              errorMessage ? null : (
                <div className="py-14 text-center">
                  <Clock className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">
                    No employee submissions yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    New uploads for your tasks will appear here.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-4">
                {submissions.map((submission) => {
                  const status = submission.reviewStatus || "Pending";
                  const statusStyle =
                    statusStyles[status] || statusStyles.Pending;

                  return (
                    <article
                      key={submission.submissionId}
                      className="rounded-2xl border border-slate-100 p-4 sm:p-5"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {submission.title || "Task submission"}
                            </h4>
                            <span
                              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusStyle}`}
                            >
                              {status}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              Employee:{" "}
                              <strong className="text-slate-700">
                                {submission.employee?.name || "Unknown"}
                              </strong>
                            </span>
                            {submission.employee?.email && (
                              <span>{submission.employee.email}</span>
                            )}
                            {submission.projectName && (
                              <span>
                                Project:{" "}
                                <strong className="text-slate-700">
                                  {submission.projectName}
                                </strong>
                              </span>
                            )}
                          </div>

                          <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                            {submission.description ||
                              "No description provided."}
                          </p>

                          <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Submitted {formatDate(submission.submittedAt)}
                            </span>
                            {submission.deadline && (
                              <span>
                                Deadline: {formatDate(submission.deadline)}
                              </span>
                            )}
                            {submission.taskStatus && (
                              <span>Task: {submission.taskStatus}</span>
                            )}
                          </div>

                          {submission.reviewComment && (
                            <p className="text-xs text-slate-500">
                              <strong>Review comment:</strong>{" "}
                              {submission.reviewComment}
                            </p>
                          )}

                          {submission.imageUrl && (
                            <a
                              href={submission.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                            >
                              View uploaded proof
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        <div className="w-full space-y-2 lg:w-72">
                          <label
                            htmlFor={`review-comment-${submission.submissionId}`}
                            className="block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                          >
                            Review comment (optional)
                          </label>
                          <textarea
                            id={`review-comment-${submission.submissionId}`}
                            rows={2}
                            value={
                              comments[submission.submissionId] ??
                              submission.reviewComment ??
                              ""
                            }
                            onChange={(event) => {
                              setComments((previous) => ({
                                ...previous,
                                [submission.submissionId]: event.target.value,
                              }));
                            }}
                            placeholder="Add feedback for the employee"
                            className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-500"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={reviewingId === submission.submissionId}
                              onClick={() => handleReview(submission, "Accepted")}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {reviewingId === submission.submissionId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={reviewingId === submission.submissionId}
                              onClick={() => handleReview(submission, "Rejected")}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {reviewingId === submission.submissionId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              Reject
                            </button>
                          </div>
                        </div>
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

export default TlSubmissions;
