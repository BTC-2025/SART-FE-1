import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { maskMobile, maskPan, maskGstin } from "../utils/masking";
import {
  getAllBusinessUsers,
  approveBusinessUser,
  rejectBusinessUser,
  deleteBusinessUser,
} from "../services/api";

export default function BusinessPersons() {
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

  const filtered = items.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${u.accountType} ${u.businessType} ${u.businessName} ${u.fullName} ${u.firstName} ${u.lastName} ${u.email} ${u.phone} ${u.panNumber}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Business Person Details</h1>
        <div
          className="bg-white rounded-xl px-4 py-2 shadow-sm text-sm font-medium"
          style={{ color: "#52378A" }}
        >
          <i className="fa fa-briefcase mr-2" /> Total: {items.length}
        </div>
      </div>

      <div className="kanchira-card">
        <div className="flex justify-end mb-4">
          <input
            type="text"
            className="kanchira-input"
            style={{ width: "260px" }}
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
          <div className="overflow-x-auto">
            <table className="kanchira-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Account Type</th>
                  <th>Business / Owner Name</th>
                  <th>Mobile Number</th>
                  <th>Email</th>
                  <th>PAN Number</th>
                  <th>GSTIN</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-gray-500">
                      No business registrations found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, idx) => {
                    const isApproved = row.approvalStatus === "approved" || row.isVerified === true;
                    const isRejected = row.approvalStatus === "rejected";
                    const ownerName =
                      row.fullName || `${row.firstName || ""} ${row.lastName || ""}`.trim() || "—";
                    return (
                      <tr key={row._id || idx}>
                        <td>{idx + 1}</td>
                        <td>
                          <span className="font-semibold uppercase text-xs">
                            {row.accountType || "secondary"}
                          </span>
                          <div className="text-xs text-gray-500">{row.businessType}</div>
                        </td>
                        <td>
                          <div className="font-semibold">{row.businessName || ownerName}</div>
                          {row.businessName && <div className="text-xs text-gray-500">{ownerName}</div>}
                        </td>
                        <td>{maskMobile(row.phone)}</td>
                        <td>{row.email}</td>
                        <td className="font-mono text-xs">{maskPan(row.panNumber)}</td>
                        <td className="font-mono text-xs">{maskGstin(row.gstin)}</td>
                        <td>
                          {isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                              <i className="fa fa-check-circle" /> Approved
                            </span>
                          ) : isRejected ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                              <i className="fa fa-ban" /> Rejected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                              <i className="fa fa-clock-o" /> Pending
                            </span>
                          )}
                        </td>
                        <td>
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
                            {!isRejected && (
                              <button
                                type="button"
                                className="btn-icon bg-amber-600 hover:bg-amber-700 text-white"
                                title="Deny / Revoke Access"
                                onClick={() => handleReject(row._id)}
                              >
                                <i className="fa fa-times text-xs" />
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
