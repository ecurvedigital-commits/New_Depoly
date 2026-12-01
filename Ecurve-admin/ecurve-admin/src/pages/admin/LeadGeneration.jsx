import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  PhoneCall,
  BellRing,
  Building,
  Mail,
  User,
  Clock,
} from "lucide-react";
import { getLeads, createLead, deleteLead } from "../../service/api/lead";

const LeadGeneration = () => {
  const [leads, setLeads] = useState([]);
  const [clientName, setClientName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchLeadsData = async () => {
    setFetching(true);
    try {
      const res = await getLeads();
      if (res?.success && Array.isArray(res?.data)) {
        setLeads(res.data);
      } else if (Array.isArray(res)) {
        setLeads(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchLeadsData();
  }, []);

  const handleAddLead = async (e) => {
    e.preventDefault();
    if (!clientName || !followUpDate) return;

    setLoading(true);
    try {
      const payload = {
        clientName,
        contactPerson,
        email,
        phone,
        followUpDate,
        notes,
      };

      const res = await createLead(payload);
      if (res?.success || res) {
        setSuccessMsg("Lead added successfully with follow-up reminder!");
        setClientName("");
        setContactPerson("");
        setEmail("");
        setPhone("");
        setFollowUpDate("");
        setNotes("");
        fetchLeadsData();
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteLead = async (id) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) return;
    try {
      await deleteLead(id);
      setLeads(leads.filter((lead) => lead._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const todayReminders = leads.filter((lead) => lead.followUpDate === todayStr);

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Lead Generation & Follow-up Tracker" />
        <main className="flex-1 p-6 sm:p-8 space-y-8 overflow-y-auto">
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {todayReminders.length > 0 && (
            <div className="p-5 bg-sky-50 border border-sky-200 rounded-3xl shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sky-800 font-extrabold text-sm">
                <BellRing className="h-5 w-5 text-sky-600 animate-bounce" />
                <span>
                  Today's Follow-up Reminders ({todayReminders.length})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayReminders.map((lead) => (
                  <div
                    key={lead._id}
                    className="bg-white p-4 rounded-2xl border border-sky-100 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        {lead.clientName}
                      </span>
                      <span className="text-[10px] bg-sky-100 text-sky-700 font-extrabold px-2 py-0.5 rounded-md">
                        Today
                      </span>
                    </div>
                    {lead.contactPerson && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <User className="h-3 w-3 text-slate-400" />{" "}
                        {lead.contactPerson}
                      </p>
                    )}
                    {lead.phone && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <PhoneCall className="h-3 w-3 text-slate-400" />{" "}
                        {lead.phone}
                      </p>
                    )}
                    {lead.notes && (
                      <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-xl">
                        "{lead.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-base font-extrabold text-slate-900">
                Add New Prospect Lead
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter prospect details and set a follow-up date to receive
                automatic alerts.
              </p>
            </div>

            <form onSubmit={handleAddLead} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Client / Company Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corp"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="client@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+1 234 567 890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    required
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Notes / Discussion Summary
                </label>
                <textarea
                  rows="2"
                  placeholder="Details about requirements, pricing discussion, or next steps..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700 resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-500/25 transition-all cursor-pointer flex items-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>Save Lead & Schedule Follow-up</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-900">
              All Generated Leads ({leads.length})
            </h3>

            {fetching ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
              </div>
            ) : leads.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No leads recorded yet. Add your first prospect above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {leads.map((lead) => {
                  const isToday = lead.followUpDate === todayStr;
                  return (
                    <div
                      key={lead._id}
                      className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
                        isToday
                          ? "bg-sky-50/50 border-sky-200"
                          : "bg-slate-50/70 border-slate-200/80"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded-lg flex items-center gap-1.5 shadow-xs">
                            <Building className="h-3 w-3 text-sky-500" />
                            {lead.clientName}
                          </span>
                          <button
                            onClick={() => handleDeleteLead(lead._id)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {lead.contactPerson && (
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5 pt-1">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            {lead.contactPerson}
                          </div>
                        )}

                        <div className="space-y-1 text-xs text-slate-600">
                          {lead.email && (
                            <div className="flex items-center gap-1.5 truncate">
                              <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{lead.email}</span>
                            </div>
                          )}
                          {lead.phone && (
                            <div className="flex items-center gap-1.5">
                              <PhoneCall className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{lead.phone}</span>
                            </div>
                          )}
                        </div>

                        {lead.notes && (
                          <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/60 italic">
                            "{lead.notes}"
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-sky-500" />
                          <span>Follow-up: {lead.followUpDate}</span>
                        </div>
                        {isToday && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 bg-sky-500 text-white rounded-md">
                            Due Today
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default LeadGeneration;
