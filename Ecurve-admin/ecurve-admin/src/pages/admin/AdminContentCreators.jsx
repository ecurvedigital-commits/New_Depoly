import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  createContentCreator,
  deleteAdminContentCreator,
  getAdminContentCreator,
  getAdminContentCreators,
  updateAdminContentCreatorContract,
  updateContentCreatorPassword,
  updateContentCreatorStatus,
} from "../../service/api/contentCreator";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  monthlyVideoTarget: "",
  monthlySalary: "",
};

const getCreatorList = (response) =>
  response?.creators ||
  response?.data?.creators ||
  (Array.isArray(response?.data) ? response.data : []);

const getCreatorId = (creator) => creator?._id || creator?.id || "";
const getMonthlyVideoTarget = (creator) =>
  creator?.monthlyVideoTarget ?? creator?.contract?.monthlyVideoTarget ?? "";
const getMonthlySalary = (creator) =>
  creator?.monthlySalary ?? creator?.contract?.monthlySalary ?? "";

const AdminContentCreators = () => {
  const [form, setForm] = useState(initialForm);
  const [creators, setCreators] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [busyCreatorId, setBusyCreatorId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [createdCreator, setCreatedCreator] = useState(null);
  const [creatorToDelete, setCreatorToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [creatorDetails, setCreatorDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [passwordCreator, setPasswordCreator] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [contractCreator, setContractCreator] = useState(null);
  const [contractForm, setContractForm] = useState({
    monthlyVideoTarget: "",
    monthlySalary: "",
  });
  const [contractLoading, setContractLoading] = useState(false);
  const [contractError, setContractError] = useState("");

  const fetchCreators = useCallback(async () => {
    try {
      setListLoading(true);
      setErrorMessage("");
      const response = await getAdminContentCreators(activeFilter);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to load creators.");
      }
      setCreators(getCreatorList(response));
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load content creators.",
      );
    } finally {
      setListLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    let isCurrentRequest = true;

    getAdminContentCreators(activeFilter)
      .then((response) => {
        if (!isCurrentRequest) return;
        if (!response?.success) {
          throw new Error(response?.message || "Failed to load creators.");
        }
        setCreators(getCreatorList(response));
        setErrorMessage("");
      })
      .catch((error) => {
        if (!isCurrentRequest) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Failed to load content creators.",
        );
      })
      .finally(() => {
        if (isCurrentRequest) setListLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [activeFilter]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setCreatedCreator(null);
    const monthlyVideoTarget = Number(form.monthlyVideoTarget);
    const monthlySalary = Number(form.monthlySalary);
    if (!Number.isInteger(monthlyVideoTarget) || monthlyVideoTarget <= 0) {
      setErrorMessage("Monthly video target must be a positive whole number.");
      return;
    }
    if (
      !String(form.monthlySalary).trim() ||
      !Number.isFinite(monthlySalary) ||
      monthlySalary < 0
    ) {
      setErrorMessage("Monthly salary must be a non-negative number.");
      return;
    }
    setLoading(true);

    try {
      const response = await createContentCreator({
        ...form,
        monthlyVideoTarget,
        monthlySalary,
      });
      if (!response?.success) {
        setErrorMessage(
          response?.message || "Failed to create content creator account.",
        );
        return;
      }

      const creator =
        response.creator ||
        response.contentCreator ||
        response.data?.creator ||
        response.data ||
        response;
      setCreatedCreator({
        name: creator.name || form.name,
        email: creator.email || form.email,
      });
      setForm(initialForm);
      setSuccessMessage(response.message || "Creator account created.");
      await fetchCreators();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          "Failed to create content creator account.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (event) => {
    setErrorMessage("");
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleOpenDetails = async (creator) => {
    const userId = getCreatorId(creator);
    setCreatorDetails({ ...creator });
    setDetailsLoading(true);
    setErrorMessage("");

    try {
      const response = await getAdminContentCreator(userId);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to load creator details.",
        );
      }
      const details =
        response.creator ||
        response.contentCreator ||
        response.data?.creator ||
        response.data ||
        response;
      setCreatorDetails(details);
    } catch (error) {
      setCreatorDetails(null);
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load creator details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleToggleStatus = async (creator) => {
    const userId = getCreatorId(creator);
    const isActive = creator.isActive === false;
    setBusyCreatorId(userId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await updateContentCreatorStatus(userId, isActive);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update creator status.");
      }
      setCreators((previous) =>
        previous
          .map((item) =>
            getCreatorId(item) === userId ? { ...item, isActive } : item,
          )
          .filter((item) => {
            if (activeFilter === "true") return item.isActive !== false;
            if (activeFilter === "false") return item.isActive === false;
            return true;
          }),
      );
      setSuccessMessage(
        response.message ||
          `Creator ${isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update creator status.",
      );
    } finally {
      setBusyCreatorId("");
    }
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();
    if (!passwordCreator) return;
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }

    const userId = getCreatorId(passwordCreator);
    try {
      setPasswordLoading(true);
      setPasswordError("");
      const response = await updateContentCreatorPassword(userId, newPassword);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update password.");
      }
      setPasswordCreator(null);
      setNewPassword("");
      setSuccessMessage(response.message || "Password updated successfully.");
    } catch (error) {
      setPasswordError(
        error.response?.data?.message ||
          error.message ||
          "Failed to update password.",
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const openContractEditor = (creator) => {
    setContractCreator(creator);
    setContractForm({
      monthlyVideoTarget: String(getMonthlyVideoTarget(creator)),
      monthlySalary: String(getMonthlySalary(creator)),
    });
    setContractError("");
  };

  const handleContractUpdate = async (event) => {
    event.preventDefault();
    if (!contractCreator) return;

    const monthlyVideoTarget = Number(contractForm.monthlyVideoTarget);
    const monthlySalary = Number(contractForm.monthlySalary);
    if (!Number.isInteger(monthlyVideoTarget) || monthlyVideoTarget <= 0) {
      setContractError("Monthly video target must be a positive whole number.");
      return;
    }
    if (
      !String(contractForm.monthlySalary).trim() ||
      !Number.isFinite(monthlySalary) ||
      monthlySalary < 0
    ) {
      setContractError("Monthly salary must be a non-negative number.");
      return;
    }

    const userId = getCreatorId(contractCreator);
    try {
      setContractLoading(true);
      setContractError("");
      const response = await updateAdminContentCreatorContract(
        userId,
        monthlyVideoTarget,
        monthlySalary,
      );
      if (!response?.success) {
        throw new Error(response?.message || "Failed to update creator contract.");
      }

      const responseData = response.data || {};
      const returnedCreator =
        response.creator ||
        response.contentCreator ||
        responseData.creator ||
        responseData;
      const returnedContract =
        returnedCreator.contract || response.contract || responseData.contract || {};
      const savedTarget =
        returnedCreator.monthlyVideoTarget ??
        returnedContract.monthlyVideoTarget ??
        monthlyVideoTarget;
      const savedSalary =
        returnedCreator.monthlySalary ??
        returnedContract.monthlySalary ??
        monthlySalary;

      setCreators((previous) =>
        previous.map((creator) =>
          getCreatorId(creator) === userId
            ? {
                ...creator,
                ...(returnedCreator._id || returnedCreator.id
                  ? returnedCreator
                  : {}),
                monthlyVideoTarget: savedTarget,
                monthlySalary: savedSalary,
                contract: {
                  ...creator.contract,
                  ...returnedContract,
                  monthlyVideoTarget: savedTarget,
                  monthlySalary: savedSalary,
                },
              }
            : creator,
        ),
      );
      setSuccessMessage(response.message || "Creator contract updated.");
      setContractCreator(null);
    } catch (error) {
      setContractError(
        error.response?.data?.message ||
          error.message ||
          "Failed to update creator contract.",
      );
    } finally {
      setContractLoading(false);
    }
  };

  const handleDeleteCreator = async () => {
    if (!creatorToDelete || deleteLoading) return;
    const userId = getCreatorId(creatorToDelete);

    try {
      setDeleteLoading(true);
      setDeleteError("");
      const response = await deleteAdminContentCreator(userId);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to delete creator.");
      }
      setCreators((previous) =>
        previous.filter((creator) => getCreatorId(creator) !== userId),
      );
      setCreatorToDelete(null);
      setSuccessMessage(response.message || "Creator deleted successfully.");
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete creator.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredCreators = creators.filter((creator) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return [creator.name, creator.email, creator.phone, creator.id]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const closeDetails = () => {
    setCreatorDetails(null);
    setDetailsLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="admin" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Content Creators" role="admin" />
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

          {createdCreator && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                Creator account created
              </div>
              <p className="mt-2 text-xs text-emerald-800">
                {createdCreator.name} · {createdCreator.email}
              </p>
            </div>
          )}

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Create a content creator account
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Set up the creator's login credentials. Passwords are never
                  shown in the account list.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Full name
                  </span>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    required
                    autoComplete="name"
                    placeholder="Creator Name"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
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
                    onChange={handleFormChange}
                    required
                    autoComplete="tel"
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Email
                  </span>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    required
                    autoComplete="email"
                    placeholder="creator@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Temporary password
                  </span>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleFormChange}
                    required
                    autoComplete="new-password"
                    placeholder="Set a temporary password"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Monthly video target
                  </span>
                  <input
                    name="monthlyVideoTarget"
                    type="number"
                    min="1"
                    step="1"
                    value={form.monthlyVideoTarget}
                    onChange={handleFormChange}
                    required
                    inputMode="numeric"
                    placeholder="15"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Monthly salary (₹)
                  </span>
                  <input
                    name="monthlySalary"
                    type="number"
                    min="0"
                    step="any"
                    value={form.monthlySalary}
                    onChange={handleFormChange}
                    required
                    inputMode="decimal"
                    placeholder="12000"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create account
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Users className="h-5 w-5 text-sky-600" />
                  Creator accounts
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  View details, reset passwords, change access, or remove a
                  creator.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, email, phone"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-sky-500 sm:w-64"
                  />
                </label>
                <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {[
                    { label: "All", value: "" },
                    { label: "Active", value: "true" },
                    { label: "Inactive", value: "false" },
                  ].map((filter) => (
                    <button
                      key={filter.label}
                      type="button"
                      onClick={() => {
                        if (activeFilter !== filter.value) {
                          setListLoading(true);
                          setActiveFilter(filter.value);
                        }
                      }}
                      className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${
                        activeFilter === filter.value
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {listLoading ? (
              <div className="flex items-center justify-center gap-2 py-14 text-xs text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
                Loading creator accounts...
              </div>
            ) : filteredCreators.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                <Users className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">
                  {search ? "No creators match your search" : "No creator accounts found"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Create a creator account using the form above.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredCreators.map((creator) => {
                  const creatorId = getCreatorId(creator);
                  const isActive = creator.isActive !== false;
                  return (
                    <article
                      key={creatorId}
                      className="rounded-2xl border border-slate-100 p-4 transition hover:border-slate-200 hover:shadow-sm sm:p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-bold uppercase text-white">
                            {(creator.name || "CC")
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-900">
                              {creator.name || "Content Creator"}
                            </h3>
                            <p className="truncate text-xs text-slate-500">
                              {creator.email}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                            isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-500">
                        {creator.phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5" />
                            {creator.phone}
                          </span>
                        )}
                        {getMonthlyVideoTarget(creator) !== "" && (
                          <span>
                            {getMonthlyVideoTarget(creator)} videos/month
                          </span>
                        )}
                        {getMonthlySalary(creator) !== "" && (
                          <span>
                            ₹
                            {Number(getMonthlySalary(creator)).toLocaleString(
                              "en-IN",
                            )}
                            /month
                          </span>
                        )}
                        {creatorId && (
                          <span className="truncate font-mono text-slate-400">
                            ID: {creatorId}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(creator)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openContractEditor(creator)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-2 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Contract
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordCreator(creator);
                            setNewPassword("");
                            setPasswordError("");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 px-3 py-2 text-[11px] font-bold text-sky-700 transition hover:bg-sky-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Password
                        </button>
                        <button
                          type="button"
                          disabled={busyCreatorId === creatorId}
                          onClick={() => handleToggleStatus(creator)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-bold transition disabled:opacity-60 ${
                            isActive
                              ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {busyCreatorId === creatorId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          {isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setCreatorToDelete(creator);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {creatorDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={closeDetails}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="creator-detail-title"
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="creator-detail-title"
                  className="text-base font-bold text-slate-900"
                >
                  Creator details
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Account information (password is not available).
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close creator details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailsLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
                Loading details...
              </div>
            ) : (
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  ["Name", creatorDetails.name],
                  ["Email", creatorDetails.email],
                  ["Phone", creatorDetails.phone],
                  [
                    "Monthly video target",
                    getMonthlyVideoTarget(creatorDetails)
                      ? `${getMonthlyVideoTarget(creatorDetails)} videos`
                      : "",
                  ],
                  [
                    "Monthly salary",
                    getMonthlySalary(creatorDetails) !== ""
                      ? `₹${Number(getMonthlySalary(creatorDetails)).toLocaleString("en-IN")}`
                      : "",
                  ],
                  [
                    "Status",
                    creatorDetails.isActive === false ? "Inactive" : "Active",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-slate-50 p-3"
                  >
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      {label}
                    </dt>
                    <dd className="mt-1 break-all text-xs font-semibold text-slate-700">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>
      )}

      {passwordCreator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!passwordLoading) setPasswordCreator(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="creator-password-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5">
              <h2
                id="creator-password-title"
                className="text-base font-bold text-slate-900"
              >
                Update password
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Set a new password for {passwordCreator.name || "this creator"}.
              </p>
            </div>
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              {passwordError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  {passwordError}
                </p>
              )}
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">
                  New password
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={passwordLoading}
                  onClick={() => setPasswordCreator(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading || newPassword.length < 8}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {passwordLoading && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Update password
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {contractCreator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!contractLoading) setContractCreator(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="creator-contract-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5">
              <h2
                id="creator-contract-title"
                className="text-base font-bold text-slate-900"
              >
                Update creator contract
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Set the monthly video target and salary for{" "}
                {contractCreator.name || "this creator"}.
              </p>
            </div>
            <form onSubmit={handleContractUpdate} className="space-y-4">
              {contractError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  {contractError}
                </p>
              )}
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">
                  Monthly video target
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  inputMode="numeric"
                  value={contractForm.monthlyVideoTarget}
                  onChange={(event) =>
                    setContractForm((previous) => ({
                      ...previous,
                      monthlyVideoTarget: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">
                  Monthly salary (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  inputMode="decimal"
                  value={contractForm.monthlySalary}
                  onChange={(event) =>
                    setContractForm((previous) => ({
                      ...previous,
                      monthlySalary: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={contractLoading}
                  onClick={() => setContractCreator(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    contractLoading ||
                    !Number.isInteger(Number(contractForm.monthlyVideoTarget)) ||
                    Number(contractForm.monthlyVideoTarget) <= 0 ||
                    contractForm.monthlySalary === "" ||
                    !Number.isFinite(Number(contractForm.monthlySalary)) ||
                    Number(contractForm.monthlySalary) < 0
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {contractLoading && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Save contract
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(creatorToDelete)}
        title="Delete creator account?"
        message={`Are you sure you want to permanently delete ${
          creatorToDelete?.name || "this content creator"
        }? This action cannot be undone.`}
        confirmText="Yes, delete"
        isLoading={deleteLoading}
        error={deleteError}
        onConfirm={handleDeleteCreator}
        onCancel={() => {
          setCreatorToDelete(null);
          setDeleteError("");
        }}
      />
    </div>
  );
};

export default AdminContentCreators;
