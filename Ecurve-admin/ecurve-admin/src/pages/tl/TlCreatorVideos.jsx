import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  Video,
  XCircle,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  getTrainerContentCreatorVideos,
  getTrainerContentCreators,
  reviewContentCreatorVideo,
} from "../../service/api/contentCreator";

const getCreatorId = (creator) => creator?._id || creator?.id || "";
const getSubmissionId = (video) => video?._id || video?.submissionId || "";

const getVideoUrl = (video) =>
  video.videoUrl ||
  (typeof video.video === "string" ? video.video : video.video?.url) ||
  video.url;

const getCreator = (video) =>
  video.creatorId || video.creator || video.contentCreatorId || {};

const getTask = (video) => video.taskId || video.task || {};

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusStyle = (status = "pending") => {
  const normalizedStatus = status.toLowerCase();
  if (normalizedStatus === "approved") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (normalizedStatus === "rejected") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const TlCreatorVideos = () => {
  const [videos, setVideos] = useState([]);
  const [creators, setCreators] = useState([]);
  const [status, setStatus] = useState("");
  const [creatorId, setCreatorId] = useState("");
  const [month, setMonth] = useState("");
  const [comments, setComments] = useState({});
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [loadingCreators, setLoadingCreators] = useState(true);
  const [reviewingId, setReviewingId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    getTrainerContentCreators()
      .then((response) => {
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load content creators.",
          );
        }
        const creatorList =
          response.creators ||
          response.data?.creators ||
          (Array.isArray(response.data) ? response.data : []);
        if (active) setCreators(creatorList);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load content creators.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingCreators(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const filters = {};
    if (status) filters.status = status;
    if (creatorId) filters.creatorId = creatorId;
    if (month) filters.month = month;

    getTrainerContentCreatorVideos(filters)
      .then((response) => {
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load creator videos.");
        }
        if (active) {
          setVideos(
            response.videos ||
              response.submissions ||
              response.data?.videos ||
              response.data?.submissions ||
              [],
          );
          setErrorMessage("");
        }
      })
      .catch((error) => {
        if (active) {
          setVideos([]);
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load creator videos.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingVideos(false);
      });

    return () => {
      active = false;
    };
  }, [status, creatorId, month]);

  const handleReview = async (video, nextStatus) => {
    const submissionId = getSubmissionId(video);
    if (!submissionId) return;

    try {
      setReviewingId(submissionId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await reviewContentCreatorVideo(
        submissionId,
        nextStatus,
        comments[submissionId] || "",
      );
      if (!response?.success) {
        throw new Error(response?.message || "Failed to review creator video.");
      }

      if (status === "pending") {
        setVideos((previous) =>
          previous.filter((item) => getSubmissionId(item) !== submissionId),
        );
      } else {
        setVideos((previous) =>
          previous.map((item) =>
            getSubmissionId(item) === submissionId
              ? { ...item, reviewStatus: nextStatus }
              : item,
          ),
        );
      }
      setSuccessMessage(
        response.message ||
          `Video ${nextStatus === "approved" ? "approved" : "rejected"}.`,
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to review creator video.",
      );
    } finally {
      setReviewingId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="trainer" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Creator Video Submissions" role="trainer" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          {(errorMessage || successMessage) && (
            <div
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

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Video className="h-4 w-4 text-indigo-600" />
                Creator video uploads
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Filter submissions by review status, creator, or submission
                month. Approve or reject videos and optionally leave feedback.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Review status
                </span>
                <select
                  value={status}
                  onChange={(event) => {
                    setLoadingVideos(true);
                    setStatus(event.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Creator
                </span>
                <select
                  value={creatorId}
                  onChange={(event) => {
                    setLoadingVideos(true);
                    setCreatorId(event.target.value);
                  }}
                  disabled={loadingCreators}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-indigo-500 disabled:opacity-60"
                >
                  <option value="">All creators</option>
                  {creators.map((creator) => (
                    <option key={getCreatorId(creator)} value={getCreatorId(creator)}>
                      {creator.name} · {creator.email}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Submission month
                </span>
                <input
                  type="month"
                  value={month}
                  onChange={(event) => {
                    setLoadingVideos(true);
                    setMonth(event.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </label>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Submissions
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {loadingVideos ? "Loading..." : `${videos.length} video(s)`}
                </p>
              </div>
              {status === "pending" && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700">
                  Pending review
                </span>
              )}
            </div>

            {loadingVideos ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-100 bg-white py-16 text-xs text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                Loading creator videos...
              </div>
            ) : videos.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center">
                <Video className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">
                  No submissions found
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Try changing or clearing the filters.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {videos.map((video, index) => {
                  const submissionId = getSubmissionId(video) || `video-${index}`;
                  const videoUrl = getVideoUrl(video);
                  const creator = getCreator(video);
                  const task = getTask(video);
                  const reviewStatus = video.reviewStatus || "pending";
                  const isPending = reviewStatus.toLowerCase() === "pending";

                  return (
                    <article
                      key={submissionId}
                      className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
                    >
                      {videoUrl ? (
                        <video
                          className="aspect-video w-full bg-slate-950 object-contain"
                          controls
                          preload="metadata"
                          src={videoUrl}
                        >
                          Your browser does not support video playback.
                        </video>
                      ) : (
                        <div className="flex aspect-video items-center justify-center bg-slate-100 text-slate-400">
                          <Video className="h-9 w-9" />
                        </div>
                      )}
                      <div className="space-y-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="break-words text-sm font-bold text-slate-900">
                              {task.title || video.title || "Creator video"}
                            </h3>
                            <p className="mt-1 break-words text-xs text-slate-500">
                              {creator.name || video.creatorName || "Content creator"}
                              {creator.email ? ` · ${creator.email}` : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(reviewStatus)}`}
                          >
                            {reviewStatus}
                          </span>
                        </div>

                        {(task.script || video.script) && (
                          <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                            {task.script || video.script}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5" />
                            Submitted {formatDate(video.submittedAt)}
                          </span>
                          {task.scheduleType && (
                            <span className="rounded-full bg-indigo-50 px-2 py-1 font-bold capitalize text-indigo-700">
                              {task.scheduleType} · {task.videoCount || 1} video(s)
                            </span>
                          )}
                        </div>

                        {videoUrl && (
                          <a
                            href={videoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
                          >
                            Open video in new tab
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}

                        {isPending && (
                          <div className="space-y-2 border-t border-slate-100 pt-4">
                            <label
                              htmlFor={`review-comment-${submissionId}`}
                              className="block text-[10px] font-bold uppercase tracking-wide text-slate-500"
                            >
                              Review comment (optional)
                            </label>
                            <textarea
                              id={`review-comment-${submissionId}`}
                              rows={2}
                              value={comments[submissionId] || ""}
                              onChange={(event) =>
                                setComments((previous) => ({
                                  ...previous,
                                  [submissionId]: event.target.value,
                                }))
                              }
                              placeholder="Add feedback for the creator"
                              className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={reviewingId === submissionId}
                                onClick={() => handleReview(video, "approved")}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {reviewingId === submissionId ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={reviewingId === submissionId}
                                onClick={() => handleReview(video, "rejected")}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                              >
                                {reviewingId === submissionId ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5" />
                                )}
                                Reject
                              </button>
                            </div>
                          </div>
                        )}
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

export default TlCreatorVideos;
