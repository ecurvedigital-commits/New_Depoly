import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Megaphone,
  Trash2,
  UserPlus,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  createMarketingEmployee,
  deleteMarketingEmployee,
  getMarketingEmployees,
  updateMarketingEmployeeStatus,
} from "../../service/api/marketingEmployee";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  designation: "",
  department: "",
  profilePhoto: null,
};

const getEmployeeList = (response) => {
  const list =
    response.marketingEmployees ||
    response.data?.marketingEmployees ||
    (Array.isArray(response.data) ? response.data : []);
  if (!Array.isArray(list)) {
    throw new Error("The marketing employees response was invalid.");
  }
  return list;
};

const AdminMarketingEmployees = () => {
  const [form, setForm] = useState(initialForm);
  const [employees, setEmployees] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [listLoading, setListLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updatingEmployeeId, setUpdatingEmployeeId] = useState("");
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchEmployees = useCallback(async () => {
    try {
      setListLoading(true);
      setErrorMessage("");
      const response = await getMarketingEmployees(activeFilter);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to load marketing employees.");
      }
      setEmployees(getEmployeeList(response));
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load marketing employees.",
      );
    } finally {
      setListLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    let isCurrentRequest = true;

    getMarketingEmployees(activeFilter)
      .then((response) => {
        if (!isCurrentRequest) return;
        if (!response?.success) {
          throw new Error(
            response?.message || "Failed to load marketing employees.",
          );
        }
        setEmployees(getEmployeeList(response));
        setErrorMessage("");
      })
      .catch((error) => {
        if (!isCurrentRequest) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Failed to load marketing employees.",
        );
      })
      .finally(() => {
        if (isCurrentRequest) setListLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [activeFilter]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: name === "profilePhoto" ? files?.[0] || null : value,
    }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setCreating(true);

    try {
      const response = await createMarketingEmployee(form);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to create marketing employee account.",
        );
      }

      setForm(initialForm);
      event.target.reset();
      setSuccessMessage(
        response.message || "Marketing employee account created successfully.",
      );
      await fetchEmployees();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to create marketing employee account.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleReactivate = async (employee) => {
    const userId = employee._id || employee.id;
    if (!userId) {
      setErrorMessage("This employee does not have a valid ID.");
      return;
    }

    try {
      setUpdatingEmployeeId(userId);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await updateMarketingEmployeeStatus(userId, true);
      if (!response?.success) {
        throw new Error(response?.message || "Failed to reactivate employee.");
      }
      setSuccessMessage(response.message || "Marketing employee reactivated.");
      await fetchEmployees();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to reactivate employee.",
      );
    } finally {
      setUpdatingEmployeeId("");
    }
  };

  const handleDeleteEmployee = async () => {
    const userId = employeeToDelete?._id || employeeToDelete?.id;
    if (!userId) {
      setDeleteError("This employee does not have a valid ID.");
      return;
    }

    try {
      setDeletingEmployee(true);
      setDeleteError("");
      const response = await deleteMarketingEmployee(userId);
      if (!response?.success) {
        throw new Error(
          response?.message || "Failed to deactivate marketing employee.",
        );
      }

      setEmployeeToDelete(null);
      setSuccessMessage(
        response.message ||
          "Marketing employee deactivated; attendance, targets, and submission history were retained.",
      );
      await fetchEmployees();
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to deactivate marketing employee.",
      );
    } finally {
      setDeletingEmployee(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="admin" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Marketing Employees" role="admin" />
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

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Create a marketing employee account
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Name, email, and password are required.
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
                    onChange={handleChange}
                    required
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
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
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Password
                  </span>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Phone <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Designation <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Department <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-sky-500"
                  />
                </label>
                <label className="space-y-1.5 sm:col-span-2 xl:col-span-3">
                  <span className="block text-xs font-semibold text-slate-600">
                    Profile photo <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    name="profilePhoto"
                    type="file"
                    accept="image/*"
                    onChange={handleChange}
                    className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {creating ? "Creating account..." : "Create account"}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-700">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Marketing employees
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {employees.length} {employees.length === 1 ? "employee" : "employees"}
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                Status
                <select
                  value={activeFilter}
                  onChange={(event) => {
                    setListLoading(true);
                    setActiveFilter(event.target.value);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="">All</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </label>
            </div>

            {listLoading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading marketing employees...
              </div>
            ) : employees.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No marketing employees found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Employee</th>
                      <th className="px-6 py-3 font-semibold">Designation</th>
                      <th className="px-6 py-3 font-semibold">Department</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="px-6 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employees.map((employee) => (
                      <tr key={employee._id || employee.id || employee.email}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {employee.profilePhoto ? (
                              <img
                                src={employee.profilePhoto}
                                alt=""
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-50 text-sm font-bold text-sky-700">
                                {employee.name?.charAt(0)?.toUpperCase() || "M"}
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {employee.name || "—"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {employee.email || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {employee.designation || "—"}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {employee.department || "—"}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              employee.isActive === false
                                ? "bg-slate-100 text-slate-600"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {employee.isActive === false ? "Inactive" : "Active"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {employee.isActive === false && (
                            <button
                              type="button"
                              disabled={
                                updatingEmployeeId ===
                                (employee._id || employee.id)
                              }
                              onClick={() => handleReactivate(employee)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                            >
                              {updatingEmployeeId ===
                              (employee._id || employee.id) ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Reactivate
                            </button>
                            )}
                            {employee.isActive !== false && (
                              <button
                                type="button"
                                disabled={
                                  deletingEmployee &&
                                  (employeeToDelete?._id || employeeToDelete?.id) ===
                                    (employee._id || employee.id)
                                }
                                onClick={() => {
                                  setDeleteError("");
                                  setEmployeeToDelete(employee);
                                }}
                                aria-label={`Deactivate ${employee.name || "marketing employee"}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
      <ConfirmModal
        isOpen={Boolean(employeeToDelete)}
        title="Deactivate marketing employee?"
        message={`${
          employeeToDelete?.name || "This account"
        } will be deactivated and will no longer be able to log in. Attendance, targets, and submission history will be retained.`}
        confirmText="Deactivate account"
        isLoading={deletingEmployee}
        error={deleteError}
        onConfirm={handleDeleteEmployee}
        onCancel={() => {
          if (!deletingEmployee) {
            setEmployeeToDelete(null);
            setDeleteError("");
          }
        }}
      />
    </div>
  );
};

export default AdminMarketingEmployees;
