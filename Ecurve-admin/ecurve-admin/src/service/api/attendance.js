import api from "../Interceptor/axios";

export const getAbsentToday = async () => {
  const response = await api.get("/attendance/absent-today");
  return response.data;
};

export const getAttendanceRecords = async (params = {}) => {
  const response = await api.get("/attendance/records", { params });
  return response.data;
};

export const getTrainerAttendanceEmployees = async () => {
  const response = await api.get("/attendance/trainer/employees");
  return response.data;
};

export const getTrainerTodayAttendance = async () => {
  const response = await api.get("/trainer/attendance/today");
  return response.data;
};

export const getTrainerSelfAttendanceEmployees = async () => {
  const response = await api.get("/trainer/attendance/employees");
  return response.data;
};

export const getTrainerAttendanceRecords = async (params = {}) => {
  const response = await api.get("/trainer/attendance/records", { params });
  return response.data;
};

export const getTrainerAttendance = async (params = {}) => {
  const response = await api.get("/trainer/attendance", { params });
  return response.data;
};

export const punchTrainerIn = async (imageFile) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await api.post("/trainer/attendance/punch-in", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const punchTrainerOut = async (imageFile) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await api.post("/trainer/attendance/punch-out", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const correctTrainerAttendance = async (attendanceId, data) => {
  const response = await api.patch(
    `/attendance/trainer/records/${encodeURIComponent(attendanceId)}/correction`,
    data,
  );
  return response.data;
};
