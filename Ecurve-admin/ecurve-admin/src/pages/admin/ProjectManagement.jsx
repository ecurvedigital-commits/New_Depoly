import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  FolderPlus,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Upload,
  Paperclip,
  User,
} from "lucide-react";
import { getAdminTrainers } from "../../service/api/trainer";
import { assignProject, getAdminProjects } from "../../service/api/project";

const ProjectManagement = () => {
  const [trainersList, setTrainersList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [loadingTrainers, setLoadingTrainers] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  const [newProject, setNewProject] = useState({
    projectName: "",
    trainerId: "",
    deadline: "",
    description: "",
    attachment: null,
  });

  const fetchTrainers = async () => {
    setLoadingTrainers(true);
    try {
      const res = await getAdminTrainers();
      if (res?.success && Array.isArray(res?.trainers)) {
        setTrainersList(res.trainers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTrainers(false);
    }
  };

  const fetchProjects = async () => {
    setLoadingProjects(true);
    try {
      const res = await getAdminProjects();
      if (res?.success && Array.isArray(res?.projects)) {
        setProjectsList(res.projects);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    fetchTrainers();
    fetchProjects();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewProject({ ...newProject, attachment: file });
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProject.projectName || !newProject.trainerId) return;

    setErrorMsg("");
    setSubmitLoading(true);

    try {
      const res = await assignProject({
        projectName: newProject.projectName,
        trainerId: newProject.trainerId,
        deadline: newProject.deadline,
        description: newProject.description,
        attachment: newProject.attachment,
      });

      if (res?.success) {
        setSuccessToast(
          res.message || "Project assigned to trainer successfully",
        );
        fetchProjects();

        setNewProject({
          projectName: "",
          trainerId: "",
          deadline: "",
          description: "",
          attachment: null,
        });

        setTimeout(() => {
          setSuccessToast("");
        }, 3500);
      } else {
        setErrorMsg(res?.message || "Failed to assign project.");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Error occurred while assigning project.",
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex relative">
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-200 text-emerald-700 px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/10 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-bold text-slate-800">Success</p>
            <p className="text-xs text-slate-500">{successToast}</p>
          </div>
        </div>
      )}

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Upload Projects to Trainer" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Upload & Assign Project
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Specify deliverables, select Trainer, and attach brief
                </p>
              </div>

              <form
                onSubmit={handleCreateProject}
                className="space-y-4 text-xs"
              >
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Next.js SaaS Platform"
                    value={newProject.projectName}
                    onChange={(e) =>
                      setNewProject({
                        ...newProject,
                        projectName: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Select Trainer
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={newProject.trainerId}
                      onChange={(e) =>
                        setNewProject({
                          ...newProject,
                          trainerId: e.target.value,
                        })
                      }
                      disabled={loadingTrainers}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium disabled:opacity-60"
                    >
                      <option value="">
                        {loadingTrainers
                          ? "Loading trainers..."
                          : "-- Choose Trainer --"}
                      </option>
                      {trainersList.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name} ({t.department || t.designation})
                        </option>
                      ))}
                    </select>
                    {loadingTrainers && (
                      <Loader2 className="h-4 w-4 animate-spin absolute right-3 top-3 text-slate-400" />
                    )}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Target Deadline
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="25-10-2026"
                    value={newProject.deadline}
                    onChange={(e) =>
                      setNewProject({ ...newProject, deadline: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 font-medium"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Project Description / Deliverables
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Complete authentication, Stripe billing, and dashboard modules deliverables."
                    value={newProject.description}
                    onChange={(e) =>
                      setNewProject({
                        ...newProject,
                        description: e.target.value,
                      })
                    }
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-sky-500 resize-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Attachment (Optional PDF / Doc / Image)
                  </label>
                  <label className="border-2 border-dashed border-slate-200 hover:border-sky-500 rounded-xl p-3 flex items-center justify-center gap-2 cursor-pointer bg-slate-50 transition-colors">
                    <Upload className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500 text-xs truncate">
                      {newProject.attachment
                        ? newProject.attachment.name
                        : "Select document or file"}
                    </span>
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitLoading}
                  className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl shadow-md shadow-sky-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <FolderPlus className="h-4 w-4" />
                      <span>Upload & Assign to Trainer</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Total Projects in Pipeline ({projectsList.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Assigned projects overview from database
                  </p>
                </div>

                <button
                  onClick={fetchProjects}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {loadingProjects ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                  <span className="text-xs">Fetching assigned projects...</span>
                </div>
              ) : projectsList.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No projects assigned yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {projectsList.map((proj) => (
                    <div
                      key={proj._id}
                      className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            {proj.projectName}
                          </h4>
                          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              Assigned Trainer:{" "}
                              <strong className="text-emerald-600">
                                {proj.trainerId?.name || "Trainer"}
                              </strong>{" "}
                              {proj.trainerId?.designation &&
                                `(${proj.trainerId.designation})`}
                            </span>
                          </p>
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2.5 py-1 bg-white rounded-md border border-slate-200 text-slate-700">
                          {proj.status || "Assigned"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100">
                        {proj.description}
                      </p>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/60">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>Deadline: {proj.deadline}</span>
                        </span>

                        {proj.attachment && (
                          <a
                            href={proj.attachment}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-sky-600 font-semibold hover:underline"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>View Document</span>
                          </a>
                        )}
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

export default ProjectManagement;
