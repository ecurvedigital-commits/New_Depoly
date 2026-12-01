import api from "../Interceptor/axios";

export const getMarketingDashboard = async () => {
  const response = await api.get("/trainer/marketing/dashboard");
  return response.data;
};

export const getMarketingEmployees = async () => {
  const response = await api.get("/trainer/marketing/employees");
  return response.data;
};

export const getMarketingEmployeesWithTargets = async (
  role = "trainer",
  filters = {},
) => {
  const normalizedRole = String(role).toLowerCase().replace(/[\s_-]/g, "");
  const endpoint =
    normalizedRole === "admin"
      ? "/admin/marketing/employees/targets"
      : "/trainer/marketing/employees/targets";
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== undefined && value !== null,
    ),
  );
  const response = await api.get(endpoint, { params });
  return response.data;
};

export const createMarketingTarget = async (target) => {
  const response = await api.post("/trainer/marketing/targets", target);
  return response.data;
};

export const createAdminMarketingTarget = async (target) => {
  const response = await api.post("/admin/marketing/targets", target);
  return response.data;
};

export const updateMarketingTarget = async (targetId, target) => {
  const response = await api.patch(
    `/trainer/marketing/targets/${targetId}`,
    target,
  );
  return response.data;
};

export const deleteMarketingTarget = async (targetId) => {
  const response = await api.delete(`/trainer/marketing/targets/${targetId}`);
  return response.data;
};

export const getMarketingTargets = async (marketingEmployeeId = "") => {
  const config = marketingEmployeeId
    ? { params: { marketingEmployeeId } }
    : undefined;
  const response = await api.get("/trainer/marketing/targets", config);
  return response.data;
};

export const getMarketingSubmissions = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value),
  );
  const response = await api.get("/trainer/marketing/submissions", { params });
  return response.data;
};

export const reviewMarketingSubmission = async (
  submissionId,
  status,
  comment,
) => {
  const payload = { status };
  if (comment?.trim()) payload.comment = comment.trim();
  const response = await api.patch(
    `/trainer/marketing/submissions/${submissionId}/review`,
    payload,
  );
  return response.data;
};

export const deleteMarketingSubmission = async (submissionId) => {
  const response = await api.delete(
    `/trainer/marketing/submissions/${submissionId}`,
  );
  return response.data;
};
