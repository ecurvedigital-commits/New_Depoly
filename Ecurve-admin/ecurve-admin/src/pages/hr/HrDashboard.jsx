import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Users,
  Clock,
  Mail,
  Phone,
  Loader2,
  ArrowRight,
  LogOut,
  Camera,
  RefreshCw,
  CheckCircle2,
  X,
} from "lucide-react";
import { getHrDashboard } from "../../service/api/hrService";
import { hrPunchOut, getHrTodayAttendance } from "../../service/api/hr";

const HrDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState(null);

  const [isPunchOutModalOpen, setIsPunchOutModalOpen] = useState(false);
  const [videoStream, setVideoStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [punchOutLoading, setPunchOutLoading] = useState(false);
  const [punchOutError, setPunchOutError] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const fetchAttendanceStatus = async () => {
    try {
      const res = await getHrTodayAttendance();
      if (res?.success) {
        setAttendance(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const [dashRes] = await Promise.all([
          getHrDashboard(),
          fetchAttendanceStatus(),
        ]);
        if (dashRes?.success) {
          setData(dashRes);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const openPunchOutCamera = async () => {
    setIsPunchOutModalOpen(true);
    setCapturedPhoto(null);
    setPunchOutError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      setVideoStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setPunchOutError("Camera access required for punch-out verification.");
    }
  };

  const closePunchOutModal = () => {
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
    setIsPunchOutModalOpen(false);
    setCapturedPhoto(null);
    setPunchOutError("");
  };

  const capturePunchOutSelfie = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setCapturedPhoto(dataUrl);

    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
  };

  const retakePunchOutPhoto = async () => {
    setCapturedPhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      setVideoStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setPunchOutError("Camera access failed.");
    }
  };

  const handlePunchOutSubmit = async () => {
    if (!capturedPhoto) {
      setPunchOutError("Selfie is required to punch out.");
      return;
    }

    setPunchOutLoading(true);
    setPunchOutError("");

    try {
      const blob = await (await fetch(capturedPhoto)).blob();
      const file = new File([blob], "hr-punchout.jpg", { type: "image/jpeg" });
      const res = await hrPunchOut(file);

      if (res?.success) {
        closePunchOutModal();
        fetchAttendanceStatus();
      } else {
        setPunchOutError(res?.message || "Punch out failed.");
      }
    } catch (err) {
      setPunchOutError(err.response?.data?.message || "Punch out failed.");
    } finally {
      setPunchOutLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="hr" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Human Resources Portal" role="hr" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {loading ? (
            <div className="py-24 flex justify-center items-center gap-2 text-slate-400 text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
              <span>Loading dashboard...</span>
            </div>
          ) : !data ? (
            <div className="py-24 text-center text-slate-400 text-xs">
              Failed to load dashboard data.
            </div>
          ) : (
            <>
              {attendance && (
                <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-purple-600/20">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Today&apos;s Attendance Log
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Punch In:{" "}
                        <span className="font-semibold text-purple-700">
                          {attendance.time || "--:--"}
                        </span>
                        {attendance.punchOutFormattedTime && (
                          <>
                            {" "}
                            &bull; Punch Out:{" "}
                            <span className="font-semibold text-rose-600">
                              {attendance.punchOutFormattedTime}
                            </span>
                          </>
                        )}
                        {attendance.totalHours && (
                          <>
                            {" "}
                            &bull; Worked:{" "}
                            <span className="font-semibold text-slate-700">
                              {attendance.totalHours}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {attendance.status === "punched-in" ? (
                    <button
                      onClick={openPunchOutCamera}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all self-start sm:self-auto"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Punch Out</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 self-start sm:self-auto">
                      Completed Today
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-medium">
                      Total Employees
                    </span>
                    <h3 className="text-2xl font-bold text-purple-600 font-mono mt-1">
                      {data.stats?.totalEmployees ?? 0}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Registered Staff
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Users className="h-6 w-6" />
                  </div>
                </div>

                <div
                  onClick={() => navigate("/hr/leaves")}
                  className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-200 transition"
                >
                  <div>
                    <span className="text-xs text-slate-400 font-medium">
                      Pending Leaves
                    </span>
                    <h3 className="text-2xl font-bold text-amber-500 font-mono mt-1">
                      {data.stats?.pendingLeaves ?? 0} Requests
                    </h3>
                    <p className="text-[11px] text-amber-600 font-semibold mt-1 flex items-center gap-1">
                      Action required <ArrowRight className="h-3 w-3" />
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Employees Directory
                  </h3>
                  <span className="text-xs text-slate-400 font-medium">
                    {data.employees?.length || 0} Total
                  </span>
                </div>

                {!data.employees || data.employees.length === 0 ? (
                  <p className="text-center text-slate-400 text-xs py-8">
                    No employees found.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.employees.map((emp) => (
                      <div
                        key={emp._id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          {emp.profilePhoto ? (
                            <img
                              src={emp.profilePhoto}
                              alt=""
                              className="h-10 w-10 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {(emp.name || "E").slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800 text-xs">
                                {emp.name}
                              </span>
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-semibold">
                                {emp.department}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium">
                              {emp.designation}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {emp.email}
                          </span>
                          <span className="hidden md:flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {emp.phone}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {isPunchOutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Punch-Out Verification
              </h3>
              <button
                onClick={closePunchOutModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {punchOutError && (
              <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {punchOutError}
              </p>
            )}

            <div className="relative w-full aspect-4/3 bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center">
              {!capturedPhoto ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <img
                  src={capturedPhoto}
                  alt="Captured"
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            <div className="pt-1">
              {!capturedPhoto ? (
                <button
                  type="button"
                  onClick={capturePunchOutSelfie}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-600/20"
                >
                  <Camera className="h-4 w-4" />
                  <span>Take Selfie</span>
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={retakePunchOutPhoto}
                    disabled={punchOutLoading}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retake</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePunchOutSubmit}
                    disabled={punchOutLoading}
                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-rose-600/20"
                  >
                    {punchOutLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Submit Punch-Out</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HrDashboard;
