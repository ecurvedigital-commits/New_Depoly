import api from "../Interceptor/axios";

export const getInvoices = async () => {
  const response = await api.get("/invoices");
  return response.data;
};

export const createInvoice = async (invoiceData) => {
  const response = await api.post("/invoices", invoiceData);
  return response.data;
};

export const deleteInvoice = async (invoiceId) => {
  const response = await api.delete(`/invoices/${invoiceId}`);
  return response.data;
};

export const sendInvoiceEmail = async (invoiceId, emailData) => {
  const response = await api.post(
    `/invoices/${invoiceId}/send-email`,
    emailData,
  );
  return response.data;
};
