import api from "../Interceptor/axios";

export const assignProject = async (data) => {
  const formData = new FormData();

  formData.append("projectName", data.projectName);
  formData.append("trainerId", data.trainerId);
  formData.append("deadline", data.deadline);
  formData.append("description", data.description);

  if (data.attachment) {
    formData.append("attachment", data.attachment);
  }

  const response = await api.post("/admin/assign-project", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getAdminProjects = async () => {
  const response = await api.get("/admin/projects");
  return response.data;
};
