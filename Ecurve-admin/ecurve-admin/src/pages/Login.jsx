import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { loginAdmin } from "../service/api/authAdmin";
import { loginHr, loginTrainer } from "../service/api/auth";
import logo from "../assets/logo.png";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      let data;
      const credentials = { email, password };

      if (selectedRole === "admin") {
        data = await loginAdmin(credentials);
      } else if (selectedRole === "hr") {
        data = await loginHr(credentials);
      } else if (selectedRole === "trainer") {
        data = await loginTrainer(credentials);
      }

      if (data?.success && data?.token) {
        localStorage.setItem("admin_token", data.token);
        localStorage.setItem("admin_user", JSON.stringify(data.user));

        setSuccessToast(data.message || "Login successful!");

        setTimeout(() => {
          if (data.user?.role === "admin") {
            navigate("/admin");
          } else if (data.user?.role === "hr") {
            navigate("/hr/punch-in");
          } else if (data.user?.role === "trainer") {
            navigate("/tl");
          } else if (
            data.user?.role === "meeting_coordinator" ||
            data.user?.role === "meeting-coordinator" ||
            data.user?.role === "meetingCoordinator"
          ) {
            navigate("/meeting-coordinator/approved-leads");
          } else if (
            data.user?.role === "lead_generator" ||
            data.user?.role === "lead-generator" ||
            data.user?.role === "leadGenerator"
          ) {
            navigate("/lead-generator/dashboard");
          } else {
            navigate("/admin");
          }
        }, 1200);
      } else {
        setErrorMsg(
          data?.message ||
            "Access denied. Invalid credentials or role unauthorized.",
        );
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Access denied. You are not authorized for this portal.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-white flex items-center justify-center p-4 overflow-hidden">
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-200 text-emerald-700 px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/10 animate-in fade-in">
          <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              Authentication Success
            </p>
            <p className="text-xs text-slate-500">{successToast}</p>
          </div>
        </div>
      )}

      <div className="absolute -top-32 -right-32 w-96 h-96 bg-sky-400/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-pink-400/15 rounded-full blur-3xl pointer-events-none animate-pulse" />

      <div className="relative z-10 w-full max-w-md bg-white border border-slate-100 rounded-3xl p-8 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src={logo}
            alt="Ecurve Logo"
            className="h-16 object-contain mb-4"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Management Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Sign in to your authorized workspace
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100/70 rounded-2xl mb-6">
          {[
            { id: "admin", label: "Admin" },
            { id: "hr", label: "HR" },
            { id: "trainer", label: "Trainer" },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedRole(r.id);
                setErrorMsg("");
              }}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                selectedRole === r.id
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/50"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              {selectedRole.toUpperCase()} Email
            </label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 h-5 w-5 text-slate-400 pointer-events-none" />
              <input
                type="email"
                required
                placeholder={
                  selectedRole === "admin"
                    ? "admin@example.com"
                    : selectedRole === "hr"
                      ? "priya.hr@gmail.com"
                      : "amit.trainer@gmail.com"
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 h-5 w-5 text-slate-400 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-sky-500/25 hover:shadow-sky-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Sign in as {selectedRole.toUpperCase()}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-8">
          &copy; {new Date().getFullYear()} Ecurve Private Limited. All rights
          reserved.
        </p>
      </div>
    </div>
  );
};

export default Login;
