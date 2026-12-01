import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import {
  getTrainerTodayAttendance,
  punchTrainerIn,
  punchTrainerOut,
} from "../service/api/attendance";

const getAttendance = (response) =>
  response?.attendance ||
  response?.data?.attendance ||
  response?.data?.record ||
  response?.data ||
  response?.record ||
  null;

const formatTime = (value) => {
  if (!value) return "--:--";
  if (typeof value === "string" && !/^\d{4}-\d{2}-\d{2}[T ]/.test(value)) {
    return value;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "--:--"
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const TrainerAttendancePunch = () => {
  const [attendance, setAttendance] = useState(null);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [action, setAction] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const selfieInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    getTrainerTodayAttendance()
      .then((response) => {
        if (response?.success === false) {
          throw new Error(
            response.message || "Unable to load today's attendance.",
          );
        }
        if (active) setAttendance(getAttendance(response));
      })
      .catch((error) => {
        if (active) {
          setAttendanceError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load today's attendance.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingAttendance(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadAttendance = useCallback(async () => {
    setAttendanceError("");
    setLoadingAttendance(true);
    try {
      const response = await getTrainerTodayAttendance();
      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to load today's attendance.",
        );
      }
      setAttendance(getAttendance(response));
    } catch (error) {
      setAttendanceError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load today's attendance.",
      );
    } finally {
      setLoadingAttendance(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    setStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop());
      return null;
    });
  }, []);

  useEffect(() => {
    if (!action || photo) return undefined;
    let active = true;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not available in this browser.");
        }
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        setStream(mediaStream);
        if (videoRef.current) videoRef.current.srcObject = mediaStream;
      } catch (error) {
        if (active) {
          setCameraError(
            error.message ||
              "Camera access denied or camera not found. Please allow camera permissions.",
          );
        }
      }
    };

    startCamera();
    return () => {
      active = false;
    };
  }, [action, photo]);

  useEffect(
    () => () => {
      stream?.getTracks().forEach((track) => track.stop());
    },
    [stream],
  );

  const closeCapture = () => {
    stopCamera();
    setAction("");
    setPhoto("");
    setPhotoFile(null);
    setCameraError("");
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    setPhoto(canvas.toDataURL("image/jpeg", 0.8));
    setPhotoFile(null);
    stopCamera();
  };

  const handleSelfieFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCameraError("Choose a valid image file for your selfie.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        stopCamera();
        setPhotoFile(file);
        setPhoto(reader.result);
        setCameraError("");
      }
    };
    reader.onerror = () => {
      setCameraError("Unable to read the selected image. Please try another.");
    };
    reader.readAsDataURL(file);
  };

  const submitPunch = async () => {
    if (!photo) return;
    setSubmitting(true);
    setAttendanceError("");
    try {
      let file = photoFile;
      if (!file) {
        const blob = await (await fetch(photo)).blob();
        file = new File([blob], `trainer-${action}.jpg`, {
          type: "image/jpeg",
        });
      }
      const response =
        action === "in" ? await punchTrainerIn(file) : await punchTrainerOut(file);
      if (response?.success === false) {
        throw new Error(response.message || `Punch-${action} failed.`);
      }
      closeCapture();
      await loadAttendance();
    } catch (error) {
      setAttendanceError(
        error.response?.data?.message ||
          error.message ||
          `Punch-${action} failed. Please try again.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const status = String(attendance?.status || "").toLowerCase();
  const punchInTime =
    attendance?.punchInFormattedTime ||
    attendance?.punchInTime ||
    attendance?.time;
  const punchOutTime =
    attendance?.punchOutFormattedTime || attendance?.punchOutTime;
  const hasPunchedIn =
    Boolean(punchInTime) ||
    ["punched-in", "punched_in", "checked-in", "checked_in"].includes(status);
  const hasPunchedOut =
    Boolean(punchOutTime) ||
    ["punched-out", "punched_out", "completed"].includes(status);
  const canPunchOut = hasPunchedIn && !hasPunchedOut;

  return (
    <>
      <section className="rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Today&apos;s Attendance
              </h2>
              {loadingAttendance ? (
                <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking attendance...
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  Punch In:{" "}
                  <span className="font-bold text-emerald-700">
                    {hasPunchedIn ? formatTime(punchInTime) : "Not punched in"}
                  </span>
                  {hasPunchedOut && (
                    <>
                      {" · "}Punch Out:{" "}
                      <span className="font-bold text-rose-600">
                        {formatTime(punchOutTime)}
                      </span>
                    </>
                  )}
                  {canPunchOut && (
                    <span className="ml-2 font-semibold text-amber-700">
                      Currently punched in
                    </span>
                  )}
                  {hasPunchedOut && (
                    <span className="ml-2 font-semibold text-emerald-700">
                      Completed
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setAction("in");
                setPhoto("");
                setPhotoFile(null);
                setCameraError("");
              }}
              disabled={loadingAttendance || hasPunchedIn}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <LogIn className="h-4 w-4" />
              Punch In
            </button>
            <button
              type="button"
              onClick={() => {
                setAction("out");
                setPhoto("");
                setPhotoFile(null);
                setCameraError("");
              }}
              disabled={loadingAttendance || !canPunchOut}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <LogOut className="h-4 w-4" />
              Punch Out
            </button>
          </div>
        </div>
        {attendanceError && (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {attendanceError}
          </p>
        )}
      </section>

      {action && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="trainer-punch-title"
            className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="trainer-punch-title" className="text-lg font-extrabold text-slate-900">
                  Punch {action === "in" ? "In" : "Out"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Capture a selfie to verify your attendance.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCapture}
                disabled={submitting}
                aria-label="Close"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cameraError && (
              <p className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {cameraError}
              </p>
            )}
            {attendanceError && (
              <p className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {attendanceError}
              </p>
            )}
            <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-slate-900">
              {photo ? (
                <img
                  src={photo}
                  alt="Selfie preview"
                  className="h-full w-full object-cover scale-x-[-1]"
                />
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover scale-x-[-1]"
                />
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
            {!photo ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={!stream || Boolean(cameraError)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" />
                  Capture Selfie
                </button>
                <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  Choose a selfie image
                  <input
                    ref={selfieInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handleSelfieFile}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPhoto("");
                    setPhotoFile(null);
                    setCameraError("");
                  }}
                  disabled={submitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retake
                </button>
                <button
                  type="button"
                  onClick={submitPunch}
                  disabled={submitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Confirm Punch {action === "in" ? "In" : "Out"}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
};

export default TrainerAttendancePunch;
