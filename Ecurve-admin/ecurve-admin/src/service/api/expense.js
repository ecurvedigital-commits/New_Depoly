import api from "../Interceptor/axios";

export const getAdminExpenses = async (month, year) => {
  const response = await api.get("/admin/expenses", {
    params: { month, year },
  });
  return response.data;
};

export const getTrainerExpenses = async ({ month, year, status } = {}) => {
  const response = await api.get("/trainer/expenses", {
    params: {
      month,
      year,
      ...(status ? { status } : {}),
    },
  });
  return response.data;
};

export const createTrainerExpense = async (data) => {
  const formData = new FormData();
  formData.append("title", data.title);
  formData.append("amount", data.amount);
  formData.append("expenseDate", data.expenseDate);
  if (data.description) formData.append("description", data.description);
  if (data.receipt) formData.append("receipt", data.receipt);

  const response = await api.post("/trainer/expenses", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const approveTrainerExpense = async (expenseId) => {
  const response = await api.patch(
    `/trainer/expenses/${encodeURIComponent(expenseId)}/approve`,
  );
  return response.data;
};

export const rejectTrainerExpense = async (expenseId) => {
  const response = await api.patch(
    `/trainer/expenses/${encodeURIComponent(expenseId)}/reject`,
  );
  return response.data;
};

export const deleteTrainerExpense = async (expenseId) => {
  const response = await api.delete(
    `/trainer/expenses/${encodeURIComponent(expenseId)}`,
  );
  return response.data;
};
