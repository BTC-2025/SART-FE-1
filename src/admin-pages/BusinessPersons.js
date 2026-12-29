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
    if (accountTypeFilter === "b2b") {
      return (
        (u.accountType || "").toLowerCase() === "b2b" ||
        String(u.businessType || "").toLowerCase().includes("b2b")
      );
    }
    return (u.accountType || "secondary").toLowerCase() === accountTypeFilter.toLowerCase();
  });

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
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-gray-500">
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
    </div>
  );
}
