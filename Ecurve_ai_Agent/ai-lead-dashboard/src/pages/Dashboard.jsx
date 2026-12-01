import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import {
  MapPin,
  Building2,
  MessageSquare,
  Phone,
  Mail,
  Send,
  CheckCircle,
} from "lucide-react";

// --- IN-FILE DUMMY DATA ---
const mockBusinesses = {
  Mumbai: [
    {
      id: 1,
      name: "Cafe Bollywood",
      phone: "+919876543210",
      email: "info@cafebolly.com",
      category: "Restaurant",
    },
    {
      id: 2,
      name: "Mumbai Fitness Hub",
      phone: "+919876543211",
      email: "contact@mumbaifit.com",
      category: "Gym",
    },
    {
      id: 3,
      name: "Marine Tech Solutions",
      phone: "+919876543212",
      email: "support@marinetech.com",
      category: "IT Services",
    },
  ],
  Delhi: [
    {
      id: 4,
      name: "Delhi Spice Restaurant",
      phone: "+919876543213",
      email: "eat@delhispice.com",
      category: "Restaurant",
    },
    {
      id: 5,
      name: "Capital Interiors",
      phone: "+919876543214",
      email: "design@capitalint.com",
      category: "Interior",
    },
  ],
  Bangalore: [
    {
      id: 6,
      name: "Silicon Valley Cafe",
      phone: "+919876543215",
      email: "coffee@siliconcafe.com",
      category: "Cafe",
    },
    {
      id: 7,
      name: "Namma Cloud Tech",
      phone: "+919876543216",
      email: "hello@nammacloud.com",
      category: "Software",
    },
  ],
};

const templates = {
  "Cold Outreach":
    "Hi [Business Name], I saw your profile in [City]. We help businesses like yours grow using AI. Let's connect?",
  "Special Offer":
    "Hello [Business Name] team, we are offering a 50% discount on our AI Lead Generation software this month. Interested?",
  Partnership:
    "Hey [Business Name], let's collaborate! Our AI tools can double your customer acquisition in [City].",
};

export default function Dashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedCity, setSelectedCity] = useState("Mumbai");
  const [selectedTemplate, setSelectedTemplate] = useState("Cold Outreach");
  const [customMessage, setCustomMessage] = useState(
    templates["Cold Outreach"],
  );
  const [sentStatus, setSentStatus] = useState({});

  const handleTemplateChange = (e) => {
    const tName = e.target.value;
    setSelectedTemplate(tName);
    setCustomMessage(templates[tName]);
  };

  const sendWhatsApp = (biz) => {
    let msg = customMessage
      .replace("[Business Name]", biz.name)
      .replace("[City]", selectedCity);

    const encodedMsg = encodeURIComponent(msg);
    const whatsappUrl = `https://wa.me/${biz.phone}?text=${encodedMsg}`;
    window.open(whatsappUrl, "_blank");

    setSentStatus((prev) => ({ ...prev, [biz.id]: true }));
  };

  const currentBusinesses = mockBusinesses[selectedCity] || [];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={onLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <Navbar />

        <div className="p-8 space-y-8 flex-1">
          {/* City & Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
              <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                <MapPin size={16} className="text-indigo-400" /> Select Target
                City
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 font-medium"
              >
                {Object.keys(mockBusinesses).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  Total Businesses Fetched
                </p>
                <h3 className="text-3xl font-bold mt-1 text-indigo-400">
                  {currentBusinesses.length}
                </h3>
              </div>
              <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20 text-indigo-400">
                <Building2 size={28} />
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">AI Outreach Engine</p>
                <h3 className="text-xl font-bold mt-1 text-emerald-400 flex items-center gap-2">
                  <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>{" "}
                  Active
                </h3>
              </div>
              <div className="bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20 text-emerald-400">
                <MessageSquare size={28} />
              </div>
            </div>
          </div>

          {/* Template Customizer Box */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <MessageSquare size={20} className="text-indigo-400" /> WhatsApp
              Message Template Customizer
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Select Template
                </label>
                <select
                  value={selectedTemplate}
                  onChange={handleTemplateChange}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                >
                  {Object.keys(templates).map((tName) => (
                    <option key={tName} value={tName}>
                      {tName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Message Preview & Editor
              </label>
              <textarea
                rows="3"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-white focus:outline-none focus:border-indigo-500 text-sm leading-relaxed"
              />
            </div>
          </div>

          {/* Businesses Data Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-semibold">
                Fetched Businesses in{" "}
                <span className="text-indigo-400">{selectedCity}</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/50 text-gray-400 text-sm border-b border-slate-800">
                    <th className="p-4 font-medium">Business Name</th>
                    <th className="p-4 font-medium">Category</th>
                    <th className="p-4 font-medium">WhatsApp Number</th>
                    <th className="p-4 font-medium">Email Address</th>
                    <th className="p-4 font-medium text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {currentBusinesses.length > 0 ? (
                    currentBusinesses.map((biz) => (
                      <tr
                        key={biz.id}
                        className="hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="p-4 font-semibold text-white">
                          {biz.name}
                        </td>
                        <td className="p-4 text-gray-300">
                          <span className="bg-slate-800 px-2.5 py-1 rounded-md text-xs text-indigo-300 border border-slate-700">
                            {biz.category}
                          </span>
                        </td>
                        <td className="p-4 text-gray-300 flex items-center gap-2">
                          <Phone size={14} className="text-emerald-400" />{" "}
                          {biz.phone}
                        </td>
                        <td className="p-4 text-gray-300">
                          <span className="flex items-center gap-2">
                            <Mail size={14} className="text-indigo-400" />{" "}
                            {biz.email}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => sendWhatsApp(biz)}
                            className={`px-4 py-2 rounded-xl font-medium flex items-center justify-center gap-2 mx-auto transition-all shadow-md ${
                              sentStatus[biz.id]
                                ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20"
                            }`}
                          >
                            {sentStatus[biz.id] ? (
                              <>
                                <CheckCircle size={16} /> Sent
                              </>
                            ) : (
                              <>
                                <Send size={16} /> Send WhatsApp
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-gray-500">
                        No businesses found for this city.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
