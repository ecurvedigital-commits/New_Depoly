import api from "../Interceptor/axios";

export const createLeadGenerator = async (data) => {
  const formData = new FormData();
  formData.append("name", data.name);
  formData.append("email", data.email);
  formData.append("password", data.password);

  ["phone", "designation", "department", "profilePhoto"].forEach((field) => {
    if (data[field]) {
      formData.append(field, data[field]);
    }
  });

  const response = await api.post("/admin/create-lead-generator", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getAdminLeadGenerators = async () => {
  const response = await api.get("/admin/lead-generators");
  return response.data;
};

export const getAdminApprovedLeadGenerators = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== undefined && value !== null,
    ),
  );
  const response = await api.get(
    "/admin/lead-generators/approved-leads",
    { params },
  );
  return response.data;
};

export const updateAdminLeadGeneratorRate = async (
  leadGeneratorId,
  perLeadRate,
) => {
  const response = await api.put(
    `/admin/lead-generators/${encodeURIComponent(leadGeneratorId)}/rate`,
    { perLeadRate },
  );
  return response.data;
};

export const updateTrainerLeadGeneratorRate = async (
  leadGeneratorId,
  perLeadRate,
) => {
  const response = await api.put(
    `/trainer/lead-generators/${leadGeneratorId}/rate`,
    { perLeadRate },
  );
  return response.data;
};

export const getTrainerLeadGeneratorLeads = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== undefined && value !== null,
    ),
  );
  const response = await api.get("/trainer/lead-generators/leads", { params });
  return response.data;
};

export const deleteTrainerLeadGeneratorLead = async (taskId) => {
  const response = await api.delete(
    `/trainer/lead-generators/leads/${encodeURIComponent(taskId)}`,
  );
  return response.data;
};

export const reviewTrainerLead = async (taskId, status, comment) => {
  const payload = { status };
  if (comment?.trim()) payload.comment = comment.trim();
  const response = await api.patch(
    `/trainer/lead-generators/leads/${encodeURIComponent(taskId)}/review`,
    payload,
  );
  return response.data;
};

export const createLeadGeneratorLead = async (data) => {
  const response = await api.post("/lead-generator/leads", data);
  return response.data;
};

export const getLeadGeneratorDashboard = async () => {
  const response = await api.get("/lead-generator/dashboard");
  return response.data;
};

export const getLeadGeneratorLeads = async () => {
  const response = await api.get("/lead-generator/leads");
  return response.data;
};
