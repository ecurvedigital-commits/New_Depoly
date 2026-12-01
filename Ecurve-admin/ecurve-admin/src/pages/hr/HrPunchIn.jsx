import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { hrPunchIn, getHrTodayAttendance } from "../../service/api/hr";

const HrPunchIn = () => {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  }, [stream]);

  const startCamera = async () => {
    try {
      setErrorMsg("");
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch {
      setErrorMsg(
        "Camera access denied or camera not found. Please allow camera permissions.",
      );
    }
  };

  useEffect(() => {
    window.history.pushState(null, "", window.location.href);

    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    const checkAttendance = async () => {
      try {
        const res = await getHrTodayAttendance();
        if (res?.success && res?.dashboard === "success") {
          navigate("/hr", { replace: true });
          return;
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCheckingStatus(false);
      }
    };

    checkAttendance();
  }, [navigate]);

  useEffect(() => {
    if (!checkingStatus && !photo) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [checkingStatus, photo, stopCamera]);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setPhoto(dataUrl);
    stopCamera();
  };

  const retakePhoto = () => {
    setPhoto(null);
    startCamera();
  };

  const handlePunchInSubmit = async () => {
    if (!photo) {
      setErrorMsg("Please capture your selfie to punch in.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const blob = await (await fetch(photo)).blob();
      const file = new File([blob], "hr-punchin.jpg", { type: "image/jpeg" });
      const res = await hrPunchIn(file);

      if (res?.success && res?.dashboard === "success") {
        stopCamera();
        navigate("/hr", { replace: true });
      } else {
        setErrorMsg(
          res?.message || "Punch-in failed. Access denied to dashboard.",
        );
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Punch-in failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        <span className="text-xs font-semibold text-slate-500">
          Checking attendance status...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex p-3 rounded-2xl bg-purple-50 text-purple-600 mb-2">
            <Camera className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            HR Attendance Punch-In
          </h2>
          <p className="text-xs text-slate-500">
            Please capture a quick verification selfie to proceed
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="relative w-full aspect-4/3 bg-slate-900 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
          {!photo ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <img
              src={photo}
              alt="Preview"
              className="w-full h-full object-cover scale-x-[-1]"
            />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <div className="space-y-2 pt-2">
          {!photo ? (
            <button
              type="button"
              onClick={capturePhoto}
              className="w-full py-3.5 px-4 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              <span>Capture Selfie</span>
            </button>
          ) : (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={retakePhoto}
                disabled={loading}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={handlePunchInSubmit}
                disabled={loading}
                className="flex-1 py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Punch-In</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HrPunchIn;
