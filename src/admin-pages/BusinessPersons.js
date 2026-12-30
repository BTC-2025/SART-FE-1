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

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAllBusinessUsers();
      setItems(Array.isArray(res.data?.businessUsers) ? res.data.businessUsers : []);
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

  const handleApprove = async (id) => {
    try {
      await approveBusinessUser(id);
      toast.success("Business user approved! Dashboard access granted.");
      load();
    } catch {
      toast.error("Approval failed.");
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectBusinessUser(id);
      toast.info("Business user access revoked.");
      load();
    } catch {
      toast.error("Action failed.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteBusinessUser(id);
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
      return accType === "b2b" || accType === "primary" || bizType.includes("b2b") || bizType.includes("organization");
    }
    return (accType || "secondary") === accountTypeFilter.toLowerCase();
  });

  const handleOpenTermsModal = (row) => {
    const existing = b2bTerms[row._id] || {
      creditLimit: 500000,
      creditUsed: 0,
      billingCycle: "NET-30",
      rateDiscountPercent: 10,
    };
    setTermsForm(existing);
    setEditingTermsRow(row);
  };

  const handleSaveTerms = (e) => {
    e.preventDefault();
    if (!editingTermsRow) return;
    const next = {
      ...b2bTerms,
      [editingTermsRow._id]: {
        creditLimit: Number(termsForm.creditLimit) || 0,
        creditUsed: Number(termsForm.creditUsed) || 0,
        billingCycle: termsForm.billingCycle || "NET-30",
        rateDiscountPercent: Number(termsForm.rateDiscountPercent) || 0,
      },
    };
    setB2bTerms(next);
    try {
      localStorage.setItem("sart_b2b_commercial_terms", JSON.stringify(next));
    } catch {}
    toast.success("B2B Credit Limit & Rate Card updated!");
    setEditingTermsRow(null);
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
        <div className="flex justify-end mb-4">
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
                      creditLimit: 500000,
                      creditUsed: 0,
                      billingCycle: "NET-30",
                      rateDiscountPercent: 10,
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
                        <td className="px-2 py-2">
                          <div className="font-semibold text-[11px]">{ownerName}</div>
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">{maskMobile(row.phone)}</td>
                        <td className="px-2 py-2 whitespace-nowrap">{row.email}</td>
                        <td className="px-2 py-2 font-mono text-[10.5px] whitespace-nowrap">{maskPan(row.panNumber)}</td>
                        <td className="px-2 py-2 font-mono text-[10.5px] whitespace-nowrap">{maskGstin(row.gstin)}</td>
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
                        <td className="px-2 py-2 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {!isApproved && (
                              <button
                                type="button"
                                className="btn-icon bg-green-600 hover:bg-green-700 text-white"
                                title="Approve & Grant Dashboard Access"
                                onClick={() => handleApprove(row._id)}
                              >
                                <i className="fa fa-check text-xs" />
                              </button>
                            )}
                            {accountTypeFilter === "b2b" && (
                              <button
                                type="button"
                                className="btn-icon bg-indigo-600 hover:bg-indigo-700 text-white"
                                title="Edit Credit Limit & Rate Card"
                                onClick={() => handleOpenTermsModal(row)}
                              >
                                <i className="fa fa-sliders text-xs" />
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-danger btn-icon"
                              title="Delete"
                              onClick={() => handleDelete(row._id)}
                            >
                              <i className="fa fa-trash text-xs" />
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
