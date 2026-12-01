import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  FileText,
  Building2,
  Send,
  Mail,
  Download,
  CreditCard,
} from "lucide-react";
import {
  getInvoices,
  createInvoice,
  deleteInvoice,
  sendInvoiceEmail,
} from "../../service/api/invoice";

const InvoiceManagement = () => {
  const [invoices, setInvoices] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [upiId, setUpiId] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [dueDate, setDueDate] = useState("");
  const [items, setItems] = useState([{ label: "", price: "" }]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [activeInvoiceForEmail, setActiveInvoiceForEmail] = useState(null);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  const fetchInvoicesData = async () => {
    setFetching(true);
    try {
      const res = await getInvoices();
      if (res?.success && Array.isArray(res?.data)) {
        setInvoices(res.data);
      } else if (Array.isArray(res)) {
        setInvoices(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchInvoicesData();
  }, []);

  const handleAddItem = () => {
    setItems([...items, { label: "", price: "" }]);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleRemoveItem = (index) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return items.reduce((acc, item) => acc + (parseFloat(item.price) || 0), 0);
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!customerName || !customerEmail || items.length === 0) return;

    setLoading(true);
    try {
      const payload = {
        customerName,
        customerEmail,
        customerAddress,
        accountNumber,
        upiId,
        invoiceDate,
        dueDate: dueDate || invoiceDate,
        items,
      };

      const res = await createInvoice(payload);
      if (res?.success || res) {
        setSuccessMsg("Invoice created & PDF bill generated successfully!");
        setCustomerName("");
        setCustomerEmail("");
        setCustomerAddress("");
        setAccountNumber("");
        setUpiId("");
        setDueDate("");
        setItems([{ label: "", price: "" }]);
        fetchInvoicesData();
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm("Are you sure you want to delete this invoice?"))
      return;
    try {
      await deleteInvoice(id);
      setInvoices(invoices.filter((inv) => inv._id !== id));
      if (selectedInvoice?._id === id) setSelectedInvoice(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePrintPDF = (invoice) => {
    setSelectedInvoice(invoice);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const openEmailModal = (invoice) => {
    setActiveInvoiceForEmail(invoice);
    setRecipientEmail(invoice.customerEmail || "");
    setEmailModalOpen(true);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!recipientEmail || !activeInvoiceForEmail) return;

    setSendingEmail(true);
    try {
      const res = await sendInvoiceEmail(activeInvoiceForEmail._id, {
        recipientEmail,
      });
      if (res?.success || res) {
        setSendingEmail(false);
        setEmailModalOpen(false);
        setSuccessMsg(`Invoice successfully sent to email: ${recipientEmail}!`);
        setTimeout(() => setSuccessMsg(""), 5000);
      }
    } catch (err) {
      console.error(err);
      setSendingEmail(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title="Customer Invoicing & PDF Bill Generator" />
        <main className="flex-1 p-6 sm:p-8 space-y-8 overflow-y-auto">
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Create New Customer Invoice
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Fill client details, account info, and bill items to generate
                  a PDF invoice.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CARE MY TRIP"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Customer Email (For sending bill)
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="client@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Invoice Date
                    </label>
                    <input
                      type="date"
                      required
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Due Date
                    </label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Billing Address & Details
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Enter complete billing address..."
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Bank Account Number / Details
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 1234567890 (IFSC: HDFC000123)"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      UPI ID (For Payments)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ecurve@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-sky-500 font-medium text-slate-700"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Invoice Items / Line Details
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Line
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80"
                    >
                      <div className="flex-1">
                        <input
                          type="text"
                          required
                          placeholder="Item Description (e.g. GMB / Website Support / Google Ads)"
                          value={item.label}
                          onChange={(e) =>
                            handleItemChange(index, "label", e.target.value)
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none font-medium text-slate-700"
                        />
                      </div>
                      <div className="w-40 sm:w-48">
                        <input
                          type="number"
                          required
                          placeholder="Price (₹)"
                          value={item.price}
                          onChange={(e) =>
                            handleItemChange(index, "price", e.target.value)
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none font-medium text-slate-700"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="text-sm font-extrabold text-slate-900">
                  Total Amount:{" "}
                  <span className="text-sky-600">
                    ₹ {calculateTotal().toLocaleString("en-IN")}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-500/25 transition-all cursor-pointer flex items-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span>Confirm & Generate PDF Invoice</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-900">
              Generated Invoices Registry ({invoices.length})
            </h3>

            {fetching ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
              </div>
            ) : invoices.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No invoices generated yet. Create your first bill above.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">
                      <th className="pb-3 px-3">Invoice #</th>
                      <th className="pb-3 px-3">Customer</th>
                      <th className="pb-3 px-3">Date</th>
                      <th className="pb-3 px-3">Total (₹)</th>
                      <th className="pb-3 px-3">Status</th>
                      <th className="pb-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                    {invoices.map((inv) => (
                      <tr key={inv._id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-3 font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-3 font-bold flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-sky-500" />
                          {inv.customerName}
                        </td>
                        <td className="py-3.5 px-3 text-slate-500">
                          {inv.invoiceDate}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-slate-900">
                          ₹ {inv.totalAmount?.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg text-[10px] font-extrabold uppercase">
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right space-x-1.5">
                          <button
                            onClick={() => handlePrintPDF(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            title="Download / Print PDF"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </button>
                          <button
                            onClick={() => openEmailModal(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            title="Send Invoice via Email"
                          >
                            <Send className="h-3.5 w-3.5" /> Email
                          </button>
                          <button
                            onClick={() => handleDeleteInvoice(inv._id)}
                            className="inline-flex items-center gap-1 p-1.5 text-slate-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {emailModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-purple-50 text-purple-600 rounded-2xl">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Send Invoice by Email
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {activeInvoiceForEmail?.invoiceNumber} -{" "}
                    {activeInvoiceForEmail?.customerName}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSendEmail} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Recipient Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="Enter client email..."
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-purple-500 font-medium text-slate-700"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-600/20 transition-all cursor-pointer flex items-center gap-2"
                >
                  {sendingEmail ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>Send Bill</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedInvoice && (
        <div className="hidden print:block fixed inset-0 bg-white z-50 p-10 font-sans text-slate-800">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex justify-between items-start border-b pb-6">
              <div>
                <h1 className="text-2xl font-black text-sky-600">
                  ECURVE DIGITAL
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Official Tax Invoice / Bill
                </p>
              </div>
              <div className="text-right">
                <h2 className="text-lg font-bold">
                  {selectedInvoice.invoiceNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Date: {selectedInvoice.invoiceDate}
                </p>
                <p className="text-xs text-slate-500">
                  Due Date: {selectedInvoice.dueDate}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase text-slate-400 mb-1">
                Billed To:
              </p>
              <h3 className="text-sm font-bold text-slate-900">
                {selectedInvoice.customerName}
              </h3>
              <p className="text-xs text-slate-600 whitespace-pre-line mt-0.5">
                {selectedInvoice.customerAddress || "N/A"}
              </p>
            </div>

            <table className="w-full text-left border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-extrabold uppercase text-slate-500 border-b border-slate-200">
                  <th className="p-3 border-r border-slate-200">Description</th>
                  <th className="p-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {selectedInvoice.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-200 text-xs">
                    <td className="p-3 border-r border-slate-200 font-medium">
                      {item.label}
                    </td>
                    <td className="p-3 text-right font-bold">
                      ₹ {parseFloat(item.price || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-start pt-4 border-t border-slate-200 text-xs">
              <div>
                {(selectedInvoice.accountNumber || selectedInvoice.upiId) && (
                  <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="font-bold text-slate-700 flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5 text-sky-500" />{" "}
                      Payment Information:
                    </p>
                    {selectedInvoice.accountNumber && (
                      <p className="text-slate-600">
                        <span className="font-semibold">Bank A/C:</span>{" "}
                        {selectedInvoice.accountNumber}
                      </p>
                    )}
                    {selectedInvoice.upiId && (
                      <p className="text-slate-600">
                        <span className="font-semibold">UPI ID:</span>{" "}
                        {selectedInvoice.upiId}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="w-64 space-y-2 text-right">
                <div className="flex justify-between font-bold text-sm">
                  <span>Total Due:</span>
                  <span className="text-sky-600">
                    ₹ {selectedInvoice.totalAmount?.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-center pt-12 text-[10px] text-slate-400 border-t">
              Thank you for your business! This is a computer-generated invoice.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceManagement;
