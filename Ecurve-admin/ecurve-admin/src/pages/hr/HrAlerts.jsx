import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Send,
  Users,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import {
  broadcastAnnouncement,
  getMyAnnouncementsFeed,
  getEmployeesList,
  sendDirectAnnouncement,
} from "../../service/api/announcementService";

const HrAlerts = () => {
  const [sendType, setSendType] = useState("broadcast");
  const [targetAudience, setTargetAudience] = useState("all");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  const [priority, setPriority] = useState("normal");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [feed, setFeed] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoadingFeed(true);
        const [feedRes, empRes] = await Promise.all([
          getMyAnnouncementsFeed(),
          getEmployeesList(),
        ]);

        if (feedRes?.data) {
          setFeed(feedRes.data);
        } else if (Array.isArray(feedRes)) {
          setFeed(feedRes);
        }

        if (empRes?.employees) {
          setEmployees(empRes.employees);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingFeed(false);
      }
    };

    fetchInitialData();
  }, []);

  const handleSendAlert = async (e) => {
    e.preventDefault();
    if (!title || !message) return;

    if (sendType === "individual" && !selectedEmployee) {
      alert("Please select an employee");
      return;
    }

    try {
      setSubmitting(true);
      let res;

      if (sendType === "broadcast") {
        res = await broadcastAnnouncement({
          targetAudience,
          priority,
          title,
          message,
        });
      } else {
        res = await sendDirectAnnouncement({
          employeeId: selectedEmployee,
          priority,
          title,
          message,
        });
      }

      if (res?.success && res?.data) {
        setFeed((prev) => [res.data, ...prev]);
        setTitle("");
        setMessage("");
        setPriority("normal");
        setSelectedEmployee("");
        setSuccessMessage(res.message || "Message sent successfully!");
        setAlertSuccess(true);
        setTimeout(() => setAlertSuccess(false), 3000);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="hr" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Send Company Alerts" role="hr" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {alertSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-2xl flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-purple-600" />
                  Compose Announcement
                </h3>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setSendType("broadcast")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      sendType === "broadcast"
                        ? "bg-white text-purple-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Broadcast</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendType("individual")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      sendType === "individual"
                        ? "bg-white text-purple-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Direct Message</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSendAlert} className="space-y-4 text-xs">
                {sendType === "broadcast" ? (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Target Audience
                    </label>
                    <select
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 font-semibold"
                    >
                      <option value="all">Everyone (All Employees)</option>
                      <option value="employee">Employees Only</option>
                      <option value="trainer">Trainers Only</option>
                      <option value="hr">HR Only</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">
                      Select Recipient Employee
                    </label>
                    <select
                      required
                      value={selectedEmployee}
                      onChange={(e) => setSelectedEmployee(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 font-semibold"
                    >
                      <option value="">-- Choose Employee --</option>
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.name} ({emp.designation} - {emp.department})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Alert Priority
                  </label>
                  <div className="flex gap-3">
                    {["normal", "high", "urgent"].map((lvl) => (
                      <button
                        type="button"
                        key={lvl}
                        onClick={() => setPriority(lvl)}
                        className={`flex-1 py-2 rounded-xl uppercase font-extrabold text-[10px] border cursor-pointer transition ${
                          priority === lvl
                            ? lvl === "urgent"
                              ? "bg-rose-500 text-white border-rose-500"
                              : lvl === "high"
                                ? "bg-amber-500 text-white border-amber-500"
                                : "bg-purple-600 text-white border-purple-600"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Alert Subject / Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Document Verification Reminder"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Detailed Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write detailed instructions or notes..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 cursor-pointer transition disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>
                    {sendType === "broadcast"
                      ? "Broadcast Announcement"
                      : "Send Direct Alert"}
                  </span>
                </button>
              </form>
            </div>

            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
                Recent Broadcasts
              </h3>

              {loadingFeed ? (
                <div className="py-12 flex justify-center items-center gap-2 text-slate-400 text-xs">
                  <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                  <span>Loading feed...</span>
                </div>
              ) : feed.length === 0 ? (
                <p className="text-center text-slate-400 text-xs py-8">
                  No announcements yet.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {feed.map((item) => (
                    <div
                      key={item._id}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[9px] uppercase px-2 py-0.5 rounded-md font-extrabold ${
                            item.priority === "urgent"
                              ? "bg-rose-100 text-rose-600"
                              : item.priority === "high"
                                ? "bg-amber-100 text-amber-600"
                                : "bg-purple-100 text-purple-600"
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-800 text-xs">
                        {item.title}
                      </h4>

                      <p className="text-slate-600 text-[11px] line-clamp-2">
                        {item.message}
                      </p>

                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                        <span className="flex items-center gap-1 font-semibold">
                          {item.targetAudience === "individual" ? (
                            <>
                              <User className="h-3 w-3 text-purple-600" />
                              <span className="text-purple-600">
                                {item.recipientId?.name || "Direct"}
                              </span>
                            </>
                          ) : (
                            <>
                              <Users className="h-3 w-3" />
                              <span className="uppercase">
                                {item.targetAudience}
                              </span>
                            </>
                          )}
                        </span>
                        <span>By {item.createdBy?.name || "HR"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default HrAlerts;
