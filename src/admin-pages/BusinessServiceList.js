import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getAllBusinessUsers } from "../services/api";
import { maskMobile } from "../utils/masking";

export default function BusinessServiceList({
  title,
  subtitle,
  itemLabel = "Item",
  itemLabelPlural = "Items",
  fetchItems,
  extractList,
  deleteItem,
}) {
  const [businessPersons, setBusinessPersons] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [bizRes, itemsRes] = await Promise.allSettled([
        getAllBusinessUsers(),
        fetchItems(),
      ]);

      const bizList =
        bizRes.status === "fulfilled" && Array.isArray(bizRes.value.data?.businessUsers)
          ? bizRes.value.data.businessUsers
          : [];

      const rawItems =
        itemsRes.status === "fulfilled" ? extractList(itemsRes.value.data) : [];

      setBusinessPersons(bizList);
      setItems(Array.isArray(rawItems) ? rawItems : []);
    } catch {
      toast.error(`Failed to load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [title]);

  const normalizePhone = (val) => String(val || "").replace(/\D/g, "").slice(-10);

  const getItemsForPerson = (person) => {
    const pid = String(person._id || person.id || "").toLowerCase();
    const pPhone = normalizePhone(person.phone || person.mobile);
    const pNames = [person.name, person.businessName]
      .filter(Boolean)
      .map((s) => String(s).trim().toLowerCase());

    return items.filter((item) => {
      const iBizId = String(item.businessId || item.ownerId || item.userId || item.partnerId || "").toLowerCase();
      const iPhone = normalizePhone(item.ownerPhone || item.phone || item.contactPhone || item.primaryMobile);
      const iName = String(item.businessName || item.ownerName || "").trim().toLowerCase();

      if (pid && iBizId && pid === iBizId) return true;
      if (pPhone && iPhone && pPhone === iPhone) return true;
      if (iName && pNames.includes(iName)) return true;
      return false;
    });
  };

  const handleDelete = async (id) => {
    if (!deleteItem) return;
    if (!window.confirm(`Are you sure you want to delete this ${itemLabel.toLowerCase()}?`)) return;
    try {
      await deleteItem(id);
      toast.success(`${itemLabel} deleted.`);
      load();
    } catch {
      toast.error(`Failed to delete ${itemLabel.toLowerCase()}.`);
    }
  };

  const filtered = businessPersons.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      p.name,
      p.businessName,
      p.phone,
      p.mobile,
      p.email,
      p.category,
      p.businessCategory,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const getItemImage = (item) => {
    if (item.image) return item.image;
    if (item.photo) return item.photo;
    if (item.coverPhoto) return item.coverPhoto;
    if (Array.isArray(item.images) && item.images.length > 0) return item.images[0];
    if (Array.isArray(item.photos) && item.photos.length > 0) return item.photos[0]?.url || item.photos[0];
    return null;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search person, mobile, category..."
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={load}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-base font-medium">No business persons found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  <th className="px-4 py-3">Business Person</th>
                  <th className="px-4 py-3">Mobile Number</th>
                  <th className="px-4 py-3">{itemLabelPlural} Added</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {filtered.map((person) => {
                  const personId = person._id || person.id;
                  const isExpanded = expandedId === personId;
                  const personItems = getItemsForPerson(person);
                  const isCompleted =
                    personItems.length > 0 ||
                    person.isApproved ||
                    person.status === "approved" ||
                    person.status === "completed";

                  return (
                    <React.Fragment key={personId}>
                      <tr className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 font-medium">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : personId)
                            }
                            className="flex items-center gap-2 text-left text-blue-600 hover:text-blue-800 font-semibold"
                          >
                            <div>
                              <div>
                                {person.fullName ||
                                  `${person.firstName || ""} ${person.lastName || ""}`.trim() ||
                                  person.name ||
                                  "—"}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {maskMobile(person.phone || person.mobile)}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-700">
                          {personItems.length}{" "}
                          {personItems.length === 1 ? itemLabel : itemLabelPlural}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isCompleted
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                              }`}
                          >
                            {isCompleted ? "Completed" : "Pending"}
                          </span>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-gray-50">
                          <td colSpan={4} className="px-6 py-4">
                            {personItems.length === 0 ? (
                              <p className="text-sm text-gray-500">
                                No {itemLabelPlural.toLowerCase()} added by this business person yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {personItems.map((item, idx) => {
                                  const imgUrl = getItemImage(item);
                                  const itemId = item.id || item._id || idx;
                                  const primaryTitle =
                                    item.name ||
                                    item.spotName ||
                                    [item.brand, item.model].filter(Boolean).join(" ") ||
                                    item.title ||
                                    `${itemLabel} #${idx + 1}`;

                                  return (
                                    <div
                                      key={itemId}
                                      className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm flex flex-col gap-3"
                                    >
                                      <div className="flex items-start gap-3">
                                        {imgUrl ? (
                                          <img
                                            src={imgUrl}
                                            alt={primaryTitle}
                                            className="w-20 h-16 object-cover rounded-md border border-gray-200 bg-gray-100 flex-shrink-0"
                                          />
                                        ) : (
                                          <div className="w-20 h-16 rounded-md border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
                                            No Image
                                          </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                          <div className="font-semibold text-gray-900 truncate">
                                            {primaryTitle}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            {item.type || item.category || item.spaceType || item.vehicleType || itemLabel}
                                          </div>
                                          <div className="text-xs text-gray-600 mt-1 truncate">
                                            {item.location || item.city || item.hub || item.address || "—"}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-between text-xs text-gray-600 border-t border-gray-100 pt-2">
                                        <span className="font-mono">
                                          {item.plate || item.regId || item.licenseNumber || item.dlNumber || item.id || "—"}
                                        </span>
                                        {deleteItem && (
                                          <button
                                            onClick={() => handleDelete(item.id || item._id)}
                                            className="px-2.5 py-1 text-xs font-medium rounded bg-red-50 text-red-600 hover:bg-red-100 transition"
                                          >
                                            Delete
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Unassigned / All Added Items (for items created without businessId/ownerPhone) */}
      {!loading && items.length > 0 && (
        <div>

        </div>
      )}
    </div>
  );
}
