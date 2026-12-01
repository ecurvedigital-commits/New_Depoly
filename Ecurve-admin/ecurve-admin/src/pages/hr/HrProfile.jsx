import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Mail,
  Phone,
  Briefcase,
  Calendar,
  ShieldCheck,
  Building2,
  Loader2,
} from "lucide-react";
import { getHrProfile } from "../../service/api/hrService";

const HrProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await getHrProfile();
        if (res?.success) {
          setProfile(res.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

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
        <Topbar title="My Profile" role="hr" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {loading ? (
            <div className="py-24 flex justify-center items-center gap-2 text-slate-400 text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
              <span>Loading profile...</span>
            </div>
          ) : !profile ? (
            <div className="py-24 text-center text-slate-400 text-xs">
              Profile details not found.
            </div>
          ) : (
            <>
              <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-sky-600 rounded-3xl p-6 sm:p-8 text-white shadow-sm">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {profile.profilePhoto ? (
                    <img
                      src={profile.profilePhoto}
                      alt={profile.name}
                      className="h-24 w-24 rounded-2xl object-cover border-2 border-white/40 shadow-lg"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-3xl font-black uppercase text-white shadow-lg">
                      {(profile.name || "HR").slice(0, 2)}
                    </div>
                  )}

                  <div className="text-center sm:text-left space-y-1">
                    <h2 className="text-2xl font-black">{profile.name}</h2>
                    <p className="text-white/80 text-sm font-medium flex items-center justify-center sm:justify-start gap-2">
                      <Briefcase className="h-4 w-4" /> {profile.designation}
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                      <span className="text-[11px] bg-white/15 px-3 py-1 rounded-full font-bold border border-white/20 uppercase tracking-wider">
                        {profile.role}
                      </span>
                      <span className="text-[11px] bg-emerald-400/20 text-emerald-100 px-3 py-1 rounded-full font-bold border border-emerald-400/30 flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" /> Active
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
                    Contact Information
                  </h3>
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">
                          Email
                        </span>
                        <span className="font-semibold text-slate-800">
                          {profile.email || "-"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">
                          Phone Number
                        </span>
                        <span className="font-semibold text-slate-800">
                          {profile.phone || "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
                    Employment Details
                  </h3>
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">
                          Department
                        </span>
                        <span className="font-semibold text-slate-800">
                          {profile.department || "-"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">
                          Member Since
                        </span>
                        <span className="font-semibold text-slate-800">
                          {formatDate(profile.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default HrProfile;
