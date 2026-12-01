import { useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { FileText, Plus, BookOpen, Download, Search } from "lucide-react";

const HrSop = () => {
  const [sops, setSops] = useState([
    { id: 1, title: "Standard Employee Leave Policy v2.1", dept: "HR & Operations", date: "01 Jan 2026", description: "Rules regarding sick, casual, emergency leaves and encashment terms." },
    { id: 2, title: "Onboarding & IT Asset Allocation Policy", dept: "Technical / IT", date: "15 Feb 2026", description: "Guidelines for device custody, VPN setup and system return at departure." },
    { id: 3, title: "Code of Conduct & Workplace Ethics", dept: "Company Wide", date: "10 Mar 2026", description: "Zero tolerance policy towards harassment and code of professional behavior." }
  ]);

  const [title, setTitle] = useState("");
  const [dept, setDept] = useState("Company Wide");
  const [description, setDescription] = useState("");
  const [showModal, setShowModal] = useState(false);

  const handleCreateSop = (e) => {
    e.preventDefault();
    if (!title || !description) return;

    const newSop = {
      id: Date.now(),
      title,
      dept,
      description,
      date: "Just Now",
    };

    setSops([newSop, ...sops]);
    setTitle("");
    setDescription("");
    setShowModal(false);
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar role="hr" />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Standard Operating Procedures (SOP)" role="hr" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {/* Header Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Standard Operating Documents</h2>
              <p className="text-xs text-slate-500">Manage internal workflows, policies, and standard guidelines</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-500/20 cursor-pointer transition w-fit"
            >
              <Plus className="h-4 w-4" /> Create New SOP
            </button>
          </div>

          {/* SOP Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sops.map((sop) => (
              <div key={sop.id} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
                      {sop.dept}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">{sop.date}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{sop.title}</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">{sop.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                  <button className="text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer">
                    <BookOpen className="h-3.5 w-3.5" /> Read SOP
                  </button>
                  <button className="text-slate-500 hover:text-slate-700 flex items-center gap-1 cursor-pointer">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add SOP Modal */}
          {showModal && (
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white border border-slate-100 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-4">
                <h3 className="text-base font-bold text-slate-900">Create New SOP Document</h3>
                <form onSubmit={handleCreateSop} className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Title of SOP</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Remote Work Security Policy"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Applicable Department</label>
                    <select
                      value={dept}
                      onChange={(e) => setDept(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-sky-500"
                    >
                      <option value="Company Wide">Company Wide</option>
                      <option value="HR & Operations">HR & Operations</option>
                      <option value="Technical / IT">Technical / IT</option>
                      <option value="Finance & Accounts">Finance & Accounts</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Brief Summary / Steps</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Describe the main objectives and instructions..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-200 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-sky-500 text-white rounded-xl font-bold cursor-pointer hover:bg-sky-600 transition"
                    >
                      Publish SOP
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default HrSop;