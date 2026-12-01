import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Upload,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../../components/ConfirmModal";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  deactivateMarketingProfile,
  getMarketingProfile,
  updateMarketingProfile,
} from "../../service/api/marketingProfile";

const getProfile = (response) =>
  response?.profile ||
  response?.data?.profile ||
  response?.data?.user ||
  response?.data ||
  response?.user ||
  {};

const MarketingEmployeeProfile = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    designation: "",
    department: "",
  });
  const [email, setEmail] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [newPhoto, setNewPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [deactivateError, setDeactivateError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    getMarketingProfile()
      .then((response) => {
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load your profile.");
        }
        if (!active) return;
        const profile = getProfile(response);
        setForm({
          name: profile.name || "",
          phone: profile.phone || "",
          designation: profile.designation || "",
          department: profile.department || "",
        });
        setEmail(profile.email || "");
        setProfilePhoto(profile.profilePhoto || "");
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load your profile.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    try {
      setSaving(true);
      const payload = { ...form };
      if (newPhoto) payload.profilePhoto = newPhoto;
      const response = await updateMarketingProfile(payload);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update your profile.");
      }

      const returnedProfile = getProfile(response);
      setForm((previous) => ({
        ...previous,
        ...Object.fromEntries(
          Object.keys(previous).map((key) => [
            key,
            returnedProfile[key] ?? previous[key],
          ]),
        ),
      }));
      setProfilePhoto(returnedProfile.profilePhoto || profilePhoto);
      setNewPhoto(null);
      setSuccessMessage(response.message || "Profile updated successfully.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    setDeactivateError("");
    try {
      setDeactivating(true);
      const response = await deactivateMarketingProfile();
      if (!response?.success) {
        throw new Error(response?.message || "Failed to deactivate your account.");
      }
      localStorage.clear();
      sessionStorage.clear();
      navigate("/login", { replace: true });
    } catch (error) {
      setDeactivateError(
        error.response?.data?.message ||
          error.message ||
          "Failed to deactivate your account.",
      );
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="marketing_employee" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="My Marketing Profile" role="marketing_employee" />
        <main className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-8">
          {(errorMessage || successMessage) && (
            <div
              role="status"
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

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl bg-white p-12 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading profile...
            </div>
          ) : (
            <>
              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6 flex items-start gap-3">
                  <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Profile information
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Update your contact and work details. Email and role cannot be changed.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSave} className="space-y-5">
                  <div className="flex items-center gap-4">
                    {newPhoto ? (
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-sm font-bold text-sky-700">
                        {newPhoto.name.slice(0, 2).toUpperCase()}
                      </div>
                    ) : profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt={form.name || "Profile"}
                        className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                        <UserRound className="h-7 w-7" />
                      </div>
                    )}
                    <label className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-600">
                        Profile photo
                      </span>
                      <span className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                        <Upload className="h-4 w-4" />
                        {newPhoto ? newPhoto.name : "Choose photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) =>
                          setNewPhoto(event.target.files?.[0] || null)
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-600">
                        Name
                      </span>
                      <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-600">
                        Email (read-only)
                      </span>
                      <input
                        value={email}
                        readOnly
                        className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-500"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-600">
                        Phone
                      </span>
                      <input
                        name="phone"
                        type="tel"
                        value={form.phone}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-600">
                        Designation
                      </span>
                      <input
                        name="designation"
                        value={form.designation}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className="block text-xs font-semibold text-slate-600">
                        Department
                      </span>
                      <input
                        name="department"
                        value={form.department}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save profile
                  </button>
                </form>
              </section>

              <section className="flex flex-col gap-4 rounded-3xl border border-rose-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Deactivate account
                    </h2>
                    <p className="mt-1 max-w-xl text-xs text-slate-500">
                      Your account will be deactivated. Marketing targets and submission history will be preserved.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeactivateError("");
                    setShowDeactivateModal(true);
                  }}
                  className="shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  Deactivate my account
                </button>
              </section>
            </>
          )}
        </main>
      </div>
      <ConfirmModal
        isOpen={showDeactivateModal}
        title="Deactivate your account?"
        message="You will be signed out and will no longer be able to access this account. Your marketing history will be preserved."
        confirmText="Deactivate account"
        isLoading={deactivating}
        error={deactivateError}
        onConfirm={handleDeactivate}
        onCancel={() => {
          if (!deactivating) setShowDeactivateModal(false);
        }}
      />
    </div>
  );
};

export default MarketingEmployeeProfile;
