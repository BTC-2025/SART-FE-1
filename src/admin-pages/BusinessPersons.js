import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { maskMobile, maskPan, maskGstin } from "../utils/masking";
import {
  getAllBusinessUsers,
  approveBusinessUser,
  rejectBusinessUser,
  deleteBusinessUser,
} from "../services/api";

export default function BusinessPersons({ accountTypeFilter = "" }) {
  const isSuperAdminView =
    typeof window !== "undefined" &&
    (Boolean(localStorage.getItem("superadmin_token")) ||
      window.location.pathname.toLowerCase().includes("/superadmin"));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [b2bTerms, setB2bTerms] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sart_b2b_commercial_terms") || "{}");
    } catch {
      return {};
    }
  });
  const [editingTermsRow, setEditingTermsRow] = useState(null);
  const [termsForm, setTermsForm] = useState({
    creditLimit: 500000,
    creditUsed: 0,
    billingCycle: "NET-30",
    rateDiscountPercent: 10,
  });
  const [isAddB2BOpen, setIsAddB2BOpen] = useState(false);
  const [addB2BForm, setAddB2BForm] = useState({
    accountType: "PRIMARY",
    businessName: "",
    ownerName: "",
    mobile: "",
    email: "",
    pan: "",
    gstin: "",
    creditLimit: 500000,
    billingCycle: "NET-30",
    discountPercent: 10,
  });
  const [paymentModalRow, setPaymentModalRow] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ utrNumber: "", amount: 0 });

  const load = async () => {
    setLoading(true);
    try {
      const shouldFetchB2B = accountTypeFilter === "b2b" || !accountTypeFilter;
      const [bizRes, b2b3005Res, b2b5000Res] = await Promise.allSettled([
        getAllBusinessUsers(),
        shouldFetchB2B
          ? fetch("/api/b2b/clients", {
            headers: { "x-admin-role": isSuperAdminView ? "SUPER_ADMIN" : "ADMIN" },
          }).then((r) => r.json())
          : Promise.resolve({ clients: [] }),
        shouldFetchB2B
          ? fetch("http://localhost:5000/api/b2b/clients", {
            headers: { "x-admin-role": isSuperAdminView ? "SUPER_ADMIN" : "ADMIN" },
          }).then((r) => r.json())
          : Promise.resolve({ clients: [] }),
      ]);
      const bizList =
        bizRes.status === "fulfilled" && Array.isArray(bizRes.value?.data?.businessUsers)
          ? bizRes.value.data.businessUsers
          : [];
      const b2b3005 =
        b2b3005Res.status === "fulfilled" && Array.isArray(b2b3005Res.value?.clients)
          ? b2b3005Res.value.clients
          : [];
      const b2b5000 =
        b2b5000Res.status === "fulfilled" && Array.isArray(b2b5000Res.value?.clients)
          ? b2b5000Res.value.clients
          : [];
      const b2bClients = [...b2b5000, ...b2b3005].map((c) => ({
        ...c,
        fullName: `${c.businessName}${c.ownerName && c.ownerName !== c.businessName ? ` (${c.ownerName})` : ""}`,
        phone: c.mobile,
        panNumber: c.pan,
        approvalStatus: String(c.status || "PENDING").toLowerCase(),
        isB2BBackendRecord: true,
      }));

      const mergedMap = new Map();
      [...bizList, ...b2bClients].forEach((u) => {
        const isLinkedRequest = Boolean(u.isB2BBackendRecord && (u.providerBusinessName || u.providerEmail || u.clientBusinessId));
        const key = isLinkedRequest
          ? `b2b:${String(u.id || u._id || u.email || "").toLowerCase()}`
          : String(u.email || u._id || u.id || "").toLowerCase();
        if (!key) return;
        const prev = mergedMap.get(key) || {};
        mergedMap.set(key, { ...prev, ...u });
      });
      setItems(Array.from(mergedMap.values()));
    } catch {
      toast.error("Failed to load business users.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (rowOrId) => {
    const row = typeof rowOrId === "object" ? rowOrId : items.find((i) => i._id === rowOrId);
    const id = typeof rowOrId === "object" ? (rowOrId.id || rowOrId._id) : rowOrId;
    try {
      if (row?.isB2BBackendRecord) {
        await Promise.allSettled([
          fetch(`http://localhost:5000/api/b2b/clients/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "APPROVED" }),
          }),
          fetch("/api/b2b/clients", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, action: "STATUS", status: "APPROVED" }),
          }),
        ]);
      } else {
        await approveBusinessUser(id);
      }
      toast.success("Business user approved! Dashboard access granted.");
      load();
    } catch {
      toast.error("Approval failed.");
    }
  };

  const handleReject = async (rowOrId) => {
    const row = typeof rowOrId === "object" ? rowOrId : items.find((i) => i._id === rowOrId);
    const id = typeof rowOrId === "object" ? (rowOrId.id || rowOrId._id) : rowOrId;
    try {
      if (row?.isB2BBackendRecord) {
        await Promise.allSettled([
          fetch(`http://localhost:5000/api/b2b/clients/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "SUSPENDED" }),
          }),
          fetch("/api/b2b/clients", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, action: "STATUS", status: "SUSPENDED" }),
          }),
        ]);
      } else {
        await rejectBusinessUser(id);
      }
      toast.info("Business user access suspended.");
      load();
    } catch {
      toast.error("Action failed.");
    }
  };

  const handleDelete = async (rowOrId) => {
    const row = typeof rowOrId === "object" ? rowOrId : items.find((i) => i._id === rowOrId);
    const id = typeof rowOrId === "object" ? (rowOrId.id || rowOrId._id) : rowOrId;
    try {
      if (row?.isB2BBackendRecord) {
        await Promise.allSettled([
          fetch(`http://localhost:5000/api/b2b/clients/${encodeURIComponent(id)}`, {
            method: "DELETE",
          }),
          fetch(`/api/b2b/clients?id=${encodeURIComponent(id)}`, {
            method: "DELETE",
          }),
        ]);
      } else {
        await deleteBusinessUser(id);
      }
      toast.success("Business user deleted!");
      load();
    } catch {
      toast.error("Delete failed.");
    }
  };

  const scopedItems = items.filter((u) => {
    if (!accountTypeFilter) return true;
    const accType = (u.accountType || "").toLowerCase();
    const bizType = String(u.businessType || "").toLowerCase();
    if (accountTypeFilter === "b2b") {
      return Boolean(u.isB2BBackendRecord) || accType === "b2b" || accType === "primary" || bizType.includes("b2b") || bizType.includes("organization");
    }
    return (accType || "secondary") === accountTypeFilter.toLowerCase();
  });

  const handleOpenTermsModal = (row) => {
    const existing = b2bTerms[row._id] || {
      creditLimit: row.creditLimit ?? 500000,
      creditUsed: row.creditUsed ?? 0,
      billingCycle: row.billingCycle || "NET-30",
      rateDiscountPercent: row.discountPercent ?? 10,
    };
    setTermsForm(existing);
    setEditingTermsRow(row);
  };

  const handleSaveTerms = async (e) => {
    e.preventDefault();
    if (!editingTermsRow) return;
    const payload = {
      creditLimit: Number(termsForm.creditLimit) || 0,
      creditUsed: Number(termsForm.creditUsed) || 0,
      billingCycle: termsForm.billingCycle || "NET-30",
      discountPercent: Number(termsForm.rateDiscountPercent) || 0,
    };
    if (editingTermsRow.isB2BBackendRecord) {
      await fetch(`http://localhost:5000/api/b2b/clients/${encodeURIComponent(editingTermsRow._id)}/terms`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => { });
    }
    const next = {
      ...b2bTerms,
      [editingTermsRow._id]: {
        ...payload,
        rateDiscountPercent: payload.discountPercent,
      },
    };
    setB2bTerms(next);
    try {
      localStorage.setItem("sart_b2b_commercial_terms", JSON.stringify(next));
    } catch { }
    toast.success("B2B Credit Limit & Rate Card updated!");
    setEditingTermsRow(null);
    load();
  };

  const handleAddB2BClient = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("http://localhost:5000/api/b2b/clients/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addB2BForm),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.message || "Failed to add B2B client");
        return;
      }
      toast.success("B2B Corporate Client added!");
      setIsAddB2BOpen(false);
      setAddB2BForm({
        accountType: "PRIMARY",
        businessName: "",
        ownerName: "",
        mobile: "",
        email: "",
        pan: "",
        gstin: "",
        creditLimit: 500000,
        billingCycle: "NET-30",
        discountPercent: 10,
      });
      load();
    } catch {
      toast.error("Unable to reach port 5000 backend.");
    }
  };

  const handleRecordManualPayment = async (e) => {
    e.preventDefault();
    if (!paymentModalRow || !paymentForm.utrNumber.trim()) return;
    try {
      const res = await fetch(
        `http://localhost:5000/api/b2b/clients/${encodeURIComponent(paymentModalRow._id)}/manual-payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(paymentForm),
        }
      );
      if (res.ok) {
        toast.success("Manual payment recorded & credit restored!");
        setPaymentModalRow(null);
        load();
      } else {
        toast.error("Failed to record payment");
      }
    } catch {
      toast.error("Unable to reach port 5000 backend.");
    }
  };

  const filtered = scopedItems.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${u.accountType} ${u.businessType} ${u.businessName} ${u.fullName} ${u.firstName} ${u.lastName} ${u.email} ${u.phone} ${u.panNumber}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          {accountTypeFilter === "primary"
            ? "Primary Business Person Details"
            : accountTypeFilter === "secondary"
              ? "Secondary Business Person Details"
              : accountTypeFilter === "b2b"
                ? "B2B Business Person Details"
                : "Business Person Details"}
        </h1>
        <div
          className="bg-white rounded-xl px-4 py-2 shadow-sm text-sm font-medium"
          style={{ color: "#52378A" }}
        >
          <i className="fa fa-briefcase mr-2" /> Total: {scopedItems.length}
        </div>
      </div>

      <div className="kanchira-card w-full">
        {scopedItems.some((u) => String(u.approvalStatus || u.status || "").toLowerCase() === "pending") && (
          <div
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <i className="fa fa-bell text-amber-600" />
              <span>
                {scopedItems.filter((u) => String(u.approvalStatus || u.status || "").toLowerCase() === "pending").length} B2B / Business request(s) pending Super Admin approval.
              </span>
            </div>
            <button
              type="button"
              onClick={load}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold border-0 cursor-pointer hover:bg-amber-700"
            >
              Refresh Queue
            </button>
          </div>
        )}
        <div className="flex justify-end items-center gap-2 mb-4 flex-wrap">
          {accountTypeFilter === "b2b" && isSuperAdminView && (
            <button
              type="button"
              onClick={() => setIsAddB2BOpen(true)}
              className="px-3 py-1.5 rounded-lg border-0 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              + Add B2B Client
            </button>
          )}
          <input
            type="text"
            className="kanchira-input border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
            style={{ width: "240px", maxWidth: "100%" }}
            placeholder="Search business users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="spinner"
              style={{
                width: 40,
                height: 40,
                borderTopColor: "#52378A",
                borderColor: "rgba(100,1,1,0.2)",
                borderWidth: 4,
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="kanchira-table w-full text-[11px]" style={{ width: "100%" }}>
              <thead>
                <tr className="text-[11px]">
                  <th className="px-2 py-2">#</th>
                  <th className="px-2 py-2">Account Type</th>
                  <th className="px-2 py-2">Business / Owner</th>
                  <th className="px-2 py-2 whitespace-nowrap">Mobile</th>
                  <th className="px-2 py-2">Email</th>
                  <th className="px-2 py-2 whitespace-nowrap">PAN</th>
                  <th className="px-2 py-2 whitespace-nowrap">GSTIN</th>
                  {accountTypeFilter === "b2b" && (
                    <>
                      <th className="px-2 py-2 whitespace-nowrap">Credit Used / Limit</th>
                      <th className="px-2 py-2 whitespace-nowrap">Billing Cycle</th>
                      <th className="px-2 py-2 whitespace-nowrap">Rate Card</th>
                    </>
                  )}
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={accountTypeFilter === "b2b" ? 12 : 9} className="text-center py-8 text-gray-500">
                      {accountTypeFilter === "b2b"
                        ? "No B2B business registrations found."
                        : "No business registrations found."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, idx) => {
                    const isApproved = row.approvalStatus === "approved" || row.isVerified === true;
                    const isRejected = row.approvalStatus === "rejected";
                    const ownerName =
                      row.fullName || `${row.firstName || ""} ${row.lastName || ""}`.trim() || row.name || "—";
                    const terms = b2bTerms[row._id] || {
                      creditLimit: row.creditLimit ?? 500000,
                      creditUsed: row.creditUsed ?? 0,
                      billingCycle: row.billingCycle || "NET-30",
                      rateDiscountPercent: row.discountPercent ?? 10,
                    };
                    return (
                      <tr key={row._id || idx} className="text-[11px]">
                        <td className="px-2 py-2">{idx + 1}</td>
                        <td className="px-2 py-2">
                          <span className="font-semibold uppercase text-[10px]">
                            {row.accountType || "secondary"}
                          </span>
                          <div className="text-[10px] text-gray-500 leading-tight">{row.businessType}</div>
                        </td>
                        <td className="px-1.5 py-2 whitespace-nowrap">
                          <div className="font-semibold text-[11px]">{ownerName}</div>
                          {(row.providerBusinessName || row.providerEmail) && (
                            <div className="text-[10px] text-indigo-700 font-semibold mt-0.5 whitespace-nowrap">
                              B2B Link: {row.providerBusinessName || row.providerEmail} → {row.businessName || ownerName}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">{isSuperAdminView ? (row.phone || "—") : maskMobile(row.phone)}</td>
                        <td className="px-2 py-2 whitespace-nowrap">{row.email}</td>
                        <td className="px-2 py-2 font-mono text-[10.5px] whitespace-nowrap">{isSuperAdminView ? (row.panNumber || "—") : maskPan(row.panNumber)}</td>
                        <td className="px-2 py-2 font-mono text-[10.5px] whitespace-nowrap">{isSuperAdminView ? (row.gstin || "—") : maskGstin(row.gstin)}</td>
                        {accountTypeFilter === "b2b" && (
                          <>
                            <td className="px-2 py-2 whitespace-nowrap">
                              <span className="font-semibold text-slate-800">
                                ₹{Number(terms.creditUsed || 0).toLocaleString("en-IN")} / ₹{Number(terms.creditLimit || 0).toLocaleString("en-IN")}
                              </span>
                            </td>
                            <td className="px-2 py-2 whitespace-nowrap">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {terms.billingCycle}
                              </span>
                            </td>
                            <td className="px-2 py-2 whitespace-nowrap">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                -{terms.rateDiscountPercent}% Custom
                              </span>
                            </td>
                          </>
                        )}
                        <td className="px-2 py-2 whitespace-nowrap">
                          {isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-green-100 text-green-700">
                              <i className="fa fa-check-circle" /> Approved
                            </span>
                          ) : isRejected ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-red-100 text-red-700">
                              <i className="fa fa-ban" /> Rejected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-100 text-amber-700">
                              <i className="fa fa-clock-o" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="px-1.5 py-2 whitespace-nowrap">
                          <div className="flex items-center gap-1 flex-nowrap">
                            {!isApproved && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border-0 text-[10px] font-semibold bg-green-600 hover:bg-green-700 text-white cursor-pointer whitespace-nowrap"
                                title="Approve & Grant Dashboard Access"
                                onClick={() => handleApprove(row)}
                              >
                                <i className="fa fa-check text-[9.5px]" />
                                <span>Approve</span>
                              </button>
                            )}
                            {isApproved && accountTypeFilter === "b2b" && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border-0 text-[10px] font-semibold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer whitespace-nowrap"
                                title="Suspend Client"
                                onClick={() => handleReject(row)}
                              >
                                <i className="fa fa-ban text-[9.5px]" />
                                <span>Suspend</span>
                              </button>
                            )}
                            {accountTypeFilter === "b2b" && (
                              <>
                                {isSuperAdminView && (
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border-0 text-[10px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer whitespace-nowrap"
                                    title="Edit Credit Limit & Rate Card"
                                    onClick={() => handleOpenTermsModal(row)}
                                  >
                                    <i className="fa fa-sliders text-[9.5px]" />
                                    <span>Terms</span>
                                  </button>
                                )}
                                {row.isB2BBackendRecord && (
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border-0 text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer whitespace-nowrap"
                                    title="Record Manual UTR Payment"
                                    onClick={() => {
                                      setPaymentForm({ utrNumber: "", amount: terms.creditUsed || 0 });
                                      setPaymentModalRow(row);
                                    }}
                                  >
                                    <i className="fa fa-indian-rupee-sign text-[9.5px]" />
                                    <span>Settle</span>
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border-0 text-[10px] font-semibold bg-red-600 hover:bg-red-700 text-white cursor-pointer whitespace-nowrap"
                              title="Delete"
                              onClick={() => handleDelete(row)}
                            >
                              <i className="fa fa-trash text-[9.5px]" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddB2BOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsAddB2BOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Add B2B Corporate Client</h3>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-600 text-xl border-0 bg-transparent cursor-pointer"
                onClick={() => setIsAddB2BOpen(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddB2BClient} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Type</label>
                  <select
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.accountType}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, accountType: e.target.value }))}
                  >
                    <option value="PRIMARY">PRIMARY (GST)</option>
                    <option value="SECONDARY">SECONDARY (Non-GST)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Billing Cycle</label>
                  <select
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.billingCycle}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, billingCycle: e.target.value }))}
                  >
                    <option value="PREPAID">PREPAID</option>
                    <option value="NET-15">NET-15</option>
                    <option value="NET-30">NET-30</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.businessName}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, businessName: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.ownerName}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, ownerName: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile *</label>
                  <input
                    type="text"
                    required
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.mobile}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, mobile: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.email}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PAN *</label>
                  <input
                    type="text"
                    required
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.pan}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional for Secondary)</label>
                  <input
                    type="text"
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.gstin}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Limit (₹)</label>
                  <input
                    type="number"
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.creditLimit}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, creditLimit: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rate Card Discount (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    value={addB2BForm.discountPercent}
                    onChange={(e) => setAddB2BForm((p) => ({ ...p, discountPercent: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
                  onClick={() => setIsAddB2BOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg border-0 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                >
                  Save B2B Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentModalRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPaymentModalRow(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Record Manual Payment — {paymentModalRow.businessName || paymentModalRow.fullName}
              </h3>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-600 text-xl border-0 bg-transparent cursor-pointer"
                onClick={() => setPaymentModalRow(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleRecordManualPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UTR / Bank Reference *</label>
                <input
                  type="text"
                  required
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={paymentForm.utrNumber}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, utrNumber: e.target.value }))}
                  placeholder="e.g. UTR436492018374"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Settled (₹)</label>
                <input
                  type="number"
                  required
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
                  onClick={() => setPaymentModalRow(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg border-0 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                >
                  Mark Paid &amp; Restore Credit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingTermsRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditingTermsRow(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                B2B Credit &amp; Rate Card — {editingTermsRow.fullName || editingTermsRow.email}
              </h3>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-600 text-xl border-0 bg-transparent cursor-pointer"
                onClick={() => setEditingTermsRow(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveTerms} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Limit (₹)</label>
                <input
                  type="number"
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={termsForm.creditLimit}
                  onChange={(e) => setTermsForm((p) => ({ ...p, creditLimit: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Used (₹)</label>
                <input
                  type="number"
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={termsForm.creditUsed}
                  onChange={(e) => setTermsForm((p) => ({ ...p, creditUsed: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Billing Cycle</label>
                <select
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={termsForm.billingCycle}
                  onChange={(e) => setTermsForm((p) => ({ ...p, billingCycle: e.target.value }))}
                >
                  <option value="PREPAID">PREPAID</option>
                  <option value="NET-15">NET-15</option>
                  <option value="NET-30">NET-30</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Rate Card Discount (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  className="kanchira-input w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={termsForm.rateDiscountPercent}
                  onChange={(e) => setTermsForm((p) => ({ ...p, rateDiscountPercent: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
                  onClick={() => setEditingTermsRow(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg border-0 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                >
                  Save Terms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
