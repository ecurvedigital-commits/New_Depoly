import { useCallback, useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import ConfirmModal from "../../components/ConfirmModal";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FolderPlus,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Briefcase,
} from "lucide-react";
import {
  addClientProject,
  deleteClientProject,
  getClientProject,
  getClientProjects,
  updateClientProject,
  updateClientProjectProgress,
} from "../../service/api/clientProject";

const getProjectRows = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.projects)) return response.data.projects;
  if (Array.isArray(response?.projects)) return response.projects;
  return [];
};

const getProjectRecord = (response) =>
  response?.data?.project || response?.data || response?.project || response;
const getProjectId = (project) => project?._id || project?.id;
const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const AddProjectClient = () => {
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [progressDrafts, setProgressDrafts] = useState({});
  const [lookupId, setLookupId] = useState("");
  const [lookupProject, setLookupProject] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingProgressId, setSavingProgressId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [formData, setFormData] = useState({
    clientName: "",
    projectName: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const fetchProjects = useCallback(async () => {
    setLoadingProjects(true);
    setProjectsError("");
    try {
      const response = await getClientProjects();
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load client projects.");
      }
      const rows = getProjectRows(response);
      setProjects(rows);
      setProgressDrafts(
        Object.fromEntries(
          rows.map((project) => [
            getProjectId(project),
            Number(project.completionPercentage) || 0,
          ]),
        ),
      );
    } catch (requestError) {
      setProjectsError(
        getErrorMessage(requestError, "Unable to load client projects."),
      );
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchProjects);
  }, [fetchProjects]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    const clientName = formData.clientName.trim();
    const projectName = formData.projectName.trim();
    if (!clientName || !projectName) {
      setErrorMessage("Client name and project name are required.");
      return;
    }

    setLoading(true);
    try {
      const response = await addClientProject({ clientName, projectName });
      if (response?.success === false) {
        throw new Error(response.message || "Failed to add client and project.");
      }
      setSuccessMessage(response?.message || "Client and project added.");
      setFormData({ clientName: "", projectName: "" });
      await fetchProjects();
    } catch (requestError) {
      setErrorMessage(
        getErrorMessage(requestError, "Unable to add client and project."),
      );
    } finally {
      setLoading(false);
    }
  };

  const loadProjectById = async (id) => {
    const response = await getClientProject(id);
    if (response?.success === false) {
      throw new Error(response.message || "Unable to load this project.");
    }
    return getProjectRecord(response);
  };

  const handleLookup = async (event) => {
    event.preventDefault();
    const id = lookupId.trim();
    if (!id) {
      setErrorMessage("Enter a project ID.");
      return;
    }

    setLookupLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const project = await loadProjectById(id);
      if (!getProjectId(project)) {
        throw new Error("Project was not found.");
      }
      setLookupProject(project);
    } catch (requestError) {
      setLookupProject(null);
      setErrorMessage(getErrorMessage(requestError, "Unable to load this project."));
    } finally {
      setLookupLoading(false);
    }
  };

  const handleStartEdit = async (project) => {
    const id = getProjectId(project);
    setErrorMessage("");
    try {
      const currentProject = await loadProjectById(id);
      setLookupProject(currentProject);
      setLookupId(id);
      setEditingProject({
        id,
        clientName: currentProject.clientName || "",
        projectName: currentProject.projectName || "",
      });
    } catch (requestError) {
      setErrorMessage(getErrorMessage(requestError, "Unable to open project."));
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingProject) return;
    const clientName = editingProject.clientName.trim();
    const projectName = editingProject.projectName.trim();
    if (!clientName || !projectName) {
      setErrorMessage("Client name and project name are required.");
      return;
    }

    setSavingEdit(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await updateClientProject(editingProject.id, {
        clientName,
        projectName,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to update this project.");
      }
      const updatedProject = {
        ...lookupProject,
        ...getProjectRecord(response),
        _id: editingProject.id,
        clientName,
        projectName,
      };
      setLookupProject(updatedProject);
      setProjects((previous) =>
        previous.map((project) =>
          getProjectId(project) === editingProject.id
            ? { ...project, clientName, projectName }
            : project,
        ),
      );
      setSuccessMessage(response?.message || "Client/project details updated.");
      setEditingProject(null);
    } catch (requestError) {
      setErrorMessage(getErrorMessage(requestError, "Unable to update this project."));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveProgress = async (project) => {
    const id = getProjectId(project);
    const completionPercentage = Number(
      progressDrafts[id] ?? project.completionPercentage ?? 0,
    );
    if (
      !Number.isInteger(completionPercentage) ||
      completionPercentage < 0 ||
      completionPercentage > 100
    ) {
      setErrorMessage("Progress must be a whole number between 0 and 100.");
      return;
    }

    setSavingProgressId(id);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await updateClientProjectProgress(
        id,
        completionPercentage,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Unable to update project progress.");
      }
      const updatedProject = {
        ...project,
        ...getProjectRecord(response),
        completionPercentage,
      };
      setLookupProject((current) =>
        getProjectId(current) === id ? updatedProject : current,
      );
      setSuccessMessage(
        response?.message ||
          (completionPercentage === 100
            ? "Project marked complete."
            : "Project progress updated."),
      );
      await fetchProjects();
    } catch (requestError) {
      setErrorMessage(
        getErrorMessage(requestError, "Unable to update project progress."),
      );
    } finally {
      setSavingProgressId("");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleteLoading(true);
    setDeleteError("");
    try {
      const response = await deleteClientProject(deleteTarget.id);
      if (response?.success === false) {
        throw new Error(response.message || "Unable to delete this project.");
      }
      setProjects((previous) =>
        previous.filter((project) => getProjectId(project) !== deleteTarget.id),
      );
      if (getProjectId(lookupProject) === deleteTarget.id) {
        setLookupProject(null);
        setLookupId("");
      }
      setEditingProject(null);
      setDeleteTarget(null);
      setSuccessMessage(
        response?.message ||
          "Project deleted. Linked active-client records remain in place.",
      );
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError, "Unable to delete this project."));
    } finally {
      setDeleteLoading(false);
    }
  };

  const renderProgressControl = (project) => {
    const id = getProjectId(project);
    const currentValue =
      progressDrafts[id] ?? (Number(project.completionPercentage) || 0);
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            aria-label={`Completion percentage for ${project.projectName}`}
            value={currentValue}
            onChange={(event) =>
              setProgressDrafts((previous) => ({
                ...previous,
                [id]: event.target.value,
              }))
            }
            className="w-20 rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-sky-500"
          />
          <span className="text-xs text-slate-500">%</span>
        </div>
        <button
          type="button"
          onClick={() => handleSaveProgress(project)}
          disabled={savingProgressId === id}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {savingProgressId === id ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            "Save"
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar title="Client & Project Directory" />
        <main className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto">
          <div className="w-full rounded-3xl border border-sky-900/50 bg-gradient-to-r from-sky-900 via-slate-900 to-sky-950 p-6 text-white shadow-xl shadow-sky-950/10 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              <FolderPlus className="h-3.5 w-3.5" />
              Shared client/project directory
            </span>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              Manage Client Projects
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Create records, update project details and track completion progress.
            </p>
          </div>

          {successMessage && (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}
          {errorMessage && (
            <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="max-w-2xl space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Add client and project
                  </h3>
                  <p className="text-xs text-slate-400">
                    Names are trimmed before saving.
                  </p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <UserPlus className="h-3.5 w-3.5 text-slate-400" />
                    Client name
                  </span>
                  <input
                    type="text"
                    name="clientName"
                    value={formData.clientName}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Acme Corp"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-sky-500 focus:bg-white"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    Project name
                  </span>
                  <input
                    type="text"
                    name="projectName"
                    value={formData.projectName}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Website SEO"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-sky-500 focus:bg-white"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-600 px-7 py-3 text-xs font-bold text-white shadow-lg shadow-sky-600/25 hover:bg-sky-700 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FolderPlus className="h-4 w-4" />
                )}
                Add Client & Project
              </button>
            </div>
          </form>

          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Active projects
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Projects at 100% completion are hidden from this list.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchProjects}
                disabled={loadingProjects}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                {loadingProjects ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Refresh
              </button>
            </div>

            {projectsError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {projectsError}
              </div>
            )}
            {loadingProjects ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading client projects...
              </div>
            ) : projects.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">
                No active projects found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-3 py-3 font-bold">Client</th>
                      <th className="px-3 py-3 font-bold">Project</th>
                      <th className="px-3 py-3 font-bold">Progress</th>
                      <th className="px-3 py-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {projects.map((project) => (
                      <tr key={getProjectId(project)}>
                        <td className="px-3 py-4 font-semibold text-slate-700">
                          {project.clientName}
                        </td>
                        <td className="px-3 py-4 text-slate-600">
                          {project.projectName}
                        </td>
                        <td className="px-3 py-4">
                          {renderProgressControl(project)}
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(project)}
                              aria-label={`Edit ${project.projectName}`}
                              className="rounded-lg p-2 text-sky-700 hover:bg-sky-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError("");
                                setDeleteTarget({
                                  id: getProjectId(project),
                                  name: project.projectName,
                                });
                              }}
                              aria-label={`Delete ${project.projectName}`}
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {editingProject && (
            <form
              onSubmit={handleSaveEdit}
              className="grid max-w-3xl gap-4 rounded-3xl border border-sky-100 bg-sky-50/40 p-6 sm:grid-cols-2"
            >
              <div className="sm:col-span-2">
                <h3 className="text-sm font-bold text-slate-900">Edit project</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Project ID: {editingProject.id}
                </p>
              </div>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Client name</span>
                <input
                  value={editingProject.clientName}
                  onChange={(event) =>
                    setEditingProject({
                      ...editingProject,
                      clientName: event.target.value,
                    })
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Project name</span>
                <input
                  value={editingProject.projectName}
                  onChange={(event) =>
                    setEditingProject({
                      ...editingProject,
                      projectName: event.target.value,
                    })
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <div className="flex gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Find project by ID
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Completed projects are not in the active list, but can still be retrieved by ID.
              </p>
            </div>
            <form onSubmit={handleLookup} className="flex max-w-2xl gap-2">
              <input
                value={lookupId}
                onChange={(event) => setLookupId(event.target.value)}
                placeholder="Project ID"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {lookupLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Find
              </button>
            </form>

            {lookupProject && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3">
                    <Building2 className="mt-0.5 h-5 w-5 text-sky-700" />
                    <div>
                      <h4 className="font-bold text-slate-900">
                        {lookupProject.clientName} — {lookupProject.projectName}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        {Number(lookupProject.completionPercentage) || 0}% complete
                        {Number(lookupProject.completionPercentage) === 100
                          ? " · Completed"
                          : ""}
                      </p>
                      <p className="mt-1 break-all text-[10px] text-slate-400">
                        ID: {getProjectId(lookupProject)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject({
                          id: getProjectId(lookupProject),
                          clientName: lookupProject.clientName || "",
                          projectName: lookupProject.projectName || "",
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget({
                          id: getProjectId(lookupProject),
                          name: lookupProject.projectName,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
                {renderProgressControl(lookupProject)}
              </div>
            )}
          </section>
        </main>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete client project?"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Linked active-client records will remain, with their project link cleared.`
            : ""
        }
        confirmText="Delete project"
        isLoading={deleteLoading}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError("");
        }}
      />
    </div>
  );
};

export default AddProjectClient;
