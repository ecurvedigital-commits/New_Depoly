import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  Loader2,
  Plus,
  Search,
  Users,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  createLeadGeneratorLead,
  getLeadGeneratorDashboard,
  getLeadGeneratorLeads,
} from "../../service/api/leadGenerator";

const getNested = (response, keys) => {
  for (const key of keys) {
    if (response?.[key] !== undefined) return response[key];
    if (response?.data?.[key] !== undefined) return response.data[key];
  }
  return undefined;
};

const getLeads = (response) => {
  const leads =
    getNested(response, ["leads", "tasks", "submissions"]) ||
    (Array.isArray(response?.data) ? response.data : []);
  return Array.isArray(leads) ? leads : [];
};

const getStatus = (lead) =>
  String(lead?.reviewStatus || lead?.status || "pending").toLowerCase();

const formatMoney = (value) => {
  if (value === undefined || value === null || value === "") return "Not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const LeadGeneratorDashboard = () => {
  const [dashboard, setDashboard] = useState({});
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [form, setForm] = useState({
    leadName: "",
    name: "",
    email: "",
    phone: "",
    companyName: "",
    description: "",
    leadDate: new Date().toISOString().slice(0, 10),
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const [dashboardResponse, leadsResponse] = await Promise.all([
        getLeadGeneratorDashboard(),
        getLeadGeneratorLeads(),
      ]);
      setDashboard(
        getNested(dashboardResponse, ["dashboard", "stats"]) ||
          dashboardResponse?.data ||
          dashboardResponse ||
          {},
      );
      setLeads(getLeads(leadsResponse));
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to load lead generator data.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateField = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.leadName.trim()) {
      setErrorMessage("Enter the lead name.");
      return;
    }

    const payload = {
      leadName: form.leadName.trim(),
      name: form.name.trim() || form.leadName.trim(),
      leadDate: form.leadDate,
      email: form.email.trim(),
      phone: form.phone.trim(),
      companyName: form.companyName.trim(),
      description: form.description.trim(),
      notes: form.description.trim(),
    };

    try {
      setSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");
      const response = await createLeadGeneratorLead(payload);
      if (response?.success === false) {
        throw new Error(response?.message || "Failed to submit lead.");
      }
      setSuccessMessage(response?.message || "Lead submitted successfully.");
      setForm({
        leadName: "",
        name: "",
        email: "",
        phone: "",
        companyName: "",
        description: "",
        leadDate: new Date().toISOString().slice(0, 10),
      });
      await loadData();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to submit lead.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusCount = (status) =>
    leads.filter((lead) => getStatus(lead) === status).length;
  const dashboardStats = dashboard?.stats || dashboard;
  const totalLeads =
    dashboardStats?.totalLeads ?? dashboardStats?.total ?? leads.length;
  const approvedLeads =
    dashboardStats?.approvedLeads ??
    dashboardStats?.approved ??
    statusCount("approved");
  const pendingLeads =
    dashboardStats?.pendingLeads ??
    dashboardStats?.pending ??
    statusCount("pending");
  const earnings =
    dashboardStats?.totalEarnings ??
    dashboardStats?.earnings ??
    dashboardStats?.incentiveAmount ??
    dashboardStats?.incentive;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar role="lead-generator" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title="Lead Generator" role="lead-generator" />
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

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total leads", value: totalLeads, icon: Users },
              { label: "Approved", value: approvedLeads, icon: CheckCircle2 },
              { label: "Pending", value: pendingLeads, icon: Loader2 },
              {
                label: "Earnings",
                value: formatMoney(earnings),
                icon: IndianRupee,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    {stat.label}
                  </p>
                  <stat.icon className="h-4 w-4 text-indigo-500" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-slate-900">
                  {loading ? "—" : stat.value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Plus className="h-5 w-5 text-indigo-600" />
              Submit a lead
            </h2>
            <form
              onSubmit={handleSubmit}
              className="mt-5 grid gap-4 md:grid-cols-2"
            >
              {[
                ["leadName", "Lead name", "text", true],
                ["name", "Contact person", "text", false],
                ["email", "Email", "email", false],
                ["phone", "Phone", "tel", false],
                ["companyName", "Company", "text", false],
                ["leadDate", "Lead date", "date", false],
              ].map(([name, label, type, required]) => (
                <label key={name} className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">
                    {label}
                  </span>
                  <input
                    name={name}
                    type={type}
                    required={required}
                    value={form[name]}
                    onChange={updateField}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </label>
              ))}
              <label className="space-y-1.5 md:col-span-2">
                <span className="text-xs font-semibold text-slate-600">
                  Notes
                </span>
                <textarea
                  name="description"
                  rows="3"
                  value={form.description}
                  onChange={updateField}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </label>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Submit lead
                </button>
              </div>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:px-7 sm:py-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Search className="h-5 w-5 text-indigo-600" />
                Submitted leads
              </h2>
            </div>
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading leads...
              </div>
            ) : leads.length === 0 ? (
              <p className="p-12 text-center text-sm text-slate-500">
                No leads submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {leads.map((lead, index) => (
                  <article
                    key={lead._id || lead.id || index}
                    className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {lead.leadName ||
                          lead.name ||
                          lead.companyName ||
                          "Lead submission"}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {[lead.email, lead.phone, lead.companyName]
                          .filter(Boolean)
                          .join(" · ") || "No contact details"}
                      </p>
                      {(lead.description || lead.notes) && (
                        <p className="mt-2 text-xs text-slate-600">
                          {lead.description || lead.notes}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold capitalize text-slate-700">
                      {getStatus(lead)}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default LeadGeneratorDashboard;
