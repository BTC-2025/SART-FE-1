import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  getAllBusinessUsers,
  getCarriers,
  toggleCarrierAvailability,
  deleteCarrier,
} from "../services/api";
import { maskMobile } from "../utils/masking";

export default function Carriers() {
  const [businessPersons, setBusinessPersons] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [carrierBookings, setCarrierBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [bizRes, vehRes, bkRes] = await Promise.allSettled([
        getAllBusinessUsers(),
        getCarriers(),
        fetch("/api/carriers/bookings", { cache: "no-store" }).then((r) =>
          r.ok ? r.json() : { bookings: [] }
        ),
      ]);

      const bizList =
        bizRes.status === "fulfilled" && Array.isArray(bizRes.value.data?.businessUsers)
          ? bizRes.value.data.businessUsers
          : [];

      const vehList =
        vehRes.status === "fulfilled"
          ? Array.isArray(vehRes.value.data?.vehicles)
            ? vehRes.value.data.vehicles
            : Array.isArray(vehRes.value.data)
              ? vehRes.value.data
              : []
          : [];

      const bkList =
        bkRes.status === "fulfilled" && Array.isArray(bkRes.value?.bookings)
          ? bkRes.value.bookings
          : [];

      setBusinessPersons(bizList);
      setVehicles(vehList);
      setCarrierBookings(bkList);
    } catch {
      toast.error("Failed to load business persons and carriers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const normalizePhone = (val) => String(val || "").replace(/\D/g, "").slice(-10);

  const getVehiclesForPerson = (person) => {
    const pid = String(person._id || person.id || "").toLowerCase();
    const pPhone = normalizePhone(person.phone || person.mobile);
    const pNames = [person.name, person.businessName]
      .filter(Boolean)
      .map((s) => String(s).trim().toLowerCase());

    return vehicles.filter((v) => {
      const vBizId = String(v.businessId || v.ownerId || v.userId || v.partnerId || "").toLowerCase();
      const vPhone = normalizePhone(v.ownerPhone || v.phone);
      const vName = String(v.businessName || v.ownerName || "").trim().toLowerCase();

      if (pid && vBizId && pid === vBizId) return true;
      if (pPhone && vPhone && pPhone === vPhone) return true;
      if (vName && pNames.includes(vName)) return true;
      return false;
    });
  };

  const handleToggleAvailability = async (carrier) => {
    const nextAvailable = !carrier.isAvailable;
    try {
      await toggleCarrierAvailability(carrier.id, nextAvailable);
      toast.success(
        `Vehicle marked as ${nextAvailable ? "Available" : "Unavailable"}.`
      );
      load();
    } catch {
      toast.error("Failed to update vehicle status.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) return;
    try {
      await deleteCarrier(id);
      toast.success("Vehicle deleted.");
      load();
    } catch {
      toast.error("Failed to delete vehicle.");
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

  const getVehicleImage = (v) => {
    if (v.image) return v.image;
    if (Array.isArray(v.images) && v.images.length > 0) return v.images[0];
    if (typeof v.images === "string" && v.images.startsWith("[")) {
      try {
        const parsed = JSON.parse(v.images);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
      } catch {
        // ignore
      }
    }
    return null;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Carrier Business Persons
          </h1>
          <p className="text-sm text-gray-500">
            Click a business person&apos;s name to view the vehicles they added.
          </p>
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
                  <th className="px-4 py-3">Vehicles Added</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {filtered.map((person) => {
                  const personId = person._id || person.id;
                  const isExpanded = expandedId === personId;
                  const personVehicles = getVehiclesForPerson(person);
                  const isCompleted =
                    personVehicles.length > 0 ||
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
                          {personVehicles.length}{" "}
                          {personVehicles.length === 1 ? "Vehicle" : "Vehicles"}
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
                            {personVehicles.length === 0 ? (
                              <p className="text-sm text-gray-500">
                                No vehicles added by this business person yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {personVehicles.map((v) => {
                                  const imgUrl = getVehicleImage(v);
                                  const available = Boolean(v.isAvailable);
                                  const weightCap = v.maxPayload
                                    ? `${v.maxPayload} ${v.weightUnit || "Tonnes"}`
                                    : v.payloadKg
                                      ? `${v.payloadKg} kg`
                                      : "—";

                                  return (
                                    <div
                                      key={v.id}
                                      className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm flex flex-col gap-3"
                                    >
                                      <div className="flex items-start gap-3">
                                        {imgUrl ? (
                                          <img
                                            src={imgUrl}
                                            alt={v.name || v.model || "Vehicle"}
                                            className="w-20 h-16 object-cover rounded-md border border-gray-200 bg-gray-100 flex-shrink-0"
                                          />
                                        ) : (
                                          <div className="w-20 h-16 rounded-md border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
                                            No Image
                                          </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                          <div className="font-semibold text-gray-900 truncate">
                                            {v.brand || "—"} {v.model || ""}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            {v.type || v.mode || "Carrier Vehicle"}
                                          </div>
                                          <span
                                            className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${available
                                              ? "bg-green-100 text-green-700"
                                              : "bg-red-100 text-red-700"
                                              }`}
                                          >
                                            {available ? "Available" : "Unavailable"}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 border-t border-gray-100 pt-2">
                                        <div>
                                          <span className="text-gray-400 block">
                                            Vehicle Number
                                          </span>
                                          <span className="font-medium text-gray-800">
                                            {v.plate || "—"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-gray-400 block">
                                            RC Number
                                          </span>
                                          <span className="font-medium text-gray-800">
                                            {v.regId || v.rcNumber || "—"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-gray-400 block">
                                            Weight Capacity
                                          </span>
                                          <span className="font-medium text-gray-800">
                                            {weightCap}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-gray-400 block">
                                            Route / Hub
                                          </span>
                                          <span className="font-medium text-gray-800 truncate block">
                                            {v.hub || v.location || "—"}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-2">
                                        <button
                                          onClick={() => handleToggleAvailability(v)}
                                          className="px-2.5 py-1 text-xs font-medium rounded border border-gray-300 hover:bg-gray-100 transition"
                                        >
                                          {available ? "Disable" : "Enable"}
                                        </button>
                                        <button
                                          onClick={() => handleDelete(v.id)}
                                          className="px-2.5 py-1 text-xs font-medium rounded bg-red-50 text-red-600 hover:bg-red-100 transition"
                                        >
                                          Delete
                                        </button>
                                      </div>

                                      {(() => {
                                        const vId = String(v.id || v._id || "").toLowerCase();
                                        const vPlate = String(v.plate || v.regId || v.rcNumber || "").toLowerCase();
                                        const vModel = `${v.brand || ""} ${v.model || ""}`.trim().toLowerCase();
                                        const matchedBooking = carrierBookings.find((bk) => {
                                          const bVid = String(bk.vehicleId || "").toLowerCase();
                                          const bReg = String(bk.vehicleReg || bk.plate || "").toLowerCase();
                                          const bName = String(bk.vehicleName || bk.title || "").toLowerCase();
                                          return (vId && bVid === vId) || (vPlate && bReg === vPlate) || (vModel && bName.includes(vModel));
                                        });
                                        if (!matchedBooking) return null;
                                        return (
                                          <div className="mt-1 p-2.5 rounded-md bg-indigo-50 border border-indigo-200 text-xs space-y-1">
                                            <div className="font-bold text-indigo-900">
                                              Booked by: {matchedBooking.customerName || matchedBooking.userName || "Customer"}
                                            </div>
                                            <div className="text-indigo-700">
                                              {matchedBooking.customerPhone || "—"} • {matchedBooking.pickupLoc || matchedBooking.source || "Pickup"} → {matchedBooking.dropLoc || matchedBooking.destination || "Drop"}
                                            </div>
                                            <div className="text-indigo-800 font-semibold">
                                              Booking ID: {matchedBooking.bookingId || matchedBooking.id} • ₹{Number(matchedBooking.totalAmount || matchedBooking.amount || 0).toLocaleString("en-IN")} ({matchedBooking.status || "Active"})
                                            </div>
                                          </div>
                                        );
                                      })()}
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

      {/* All User Carrier & Truck Bookings (Vehicle + Booked User) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mt-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              User Carrier &amp; Truck Bookings ({carrierBookings.length})
            </h2>
            <p className="text-xs text-gray-500">
              Every user-booked carrier vehicle and the user who booked it
            </p>
          </div>
        </div>
        {carrierBookings.length === 0 ? (
          <div className="text-sm text-gray-500 py-4 text-center">
            No user carrier bookings yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Booking ID</th>
                  <th className="px-4 py-2.5 text-left">Vehicle</th>
                  <th className="px-4 py-2.5 text-left">Booked By (User)</th>
                  <th className="px-4 py-2.5 text-left">Route</th>
                  <th className="px-4 py-2.5 text-left">Amount</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {carrierBookings.map((bk, idx) => (
                  <tr key={bk.bookingId || bk.id || idx} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-semibold text-indigo-700">
                      {bk.bookingId || bk.id || `CRG-${idx + 1}`}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900">
                        {bk.vehicleName || bk.title || "Carrier Truck"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {bk.vehicleReg || bk.plate || bk.vehicleId || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900">
                        {bk.customerName || bk.userName || bk.passengerName || "Customer"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {bk.customerPhone || "—"}
                        {bk.customerEmail ? ` • ${bk.customerEmail}` : ""}
                        {bk.userId ? ` • ID: ${bk.userId}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">
                      {bk.pickupLoc || bk.pickup || bk.source || "Pickup"} →{" "}
                      {bk.dropLoc || bk.drop || bk.destination || "Drop"}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-gray-900">
                      ₹{Number(bk.totalAmount || bk.amount || bk.cost || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                        {bk.status || "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
