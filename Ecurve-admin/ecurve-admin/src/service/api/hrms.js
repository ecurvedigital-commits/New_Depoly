import api from "../Interceptor/axios";

export const getHrmsEmployees = async () => {
  const response = await api.get("/hrms/employees");
  return response.data;
};

export const getHrmsMonthlyReport = async (userId, month, year) => {
  const response = await api.get("/hrms/monthly-report", {
    params: {
      userId,
      month,
      year,
    },
  });
  return response.data;
};

export const getHrmsYearlyReport = async (userId, year) => {
  const response = await api.get("/hrms/yearly-report", {
    params: {
      userId,
      year,
    },
  });
  return response.data;
};