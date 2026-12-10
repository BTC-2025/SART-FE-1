// Demo data. Replace these with calls to your real booking / ticket services.
export type Booking = {
  id: string;
  mobile: string;
  type: "Cargo / FTL" | "Cab" | "Bus";
  route: string;
  pickup: string;
  vehicle: string;
  status: "Confirmed" | "Completed" | "Cancelled" | "Payment Pending";
  dispatch: "Driver not assigned" | "Driver assigned" | "Trip completed" | "Not applicable";
  fare: number;
  paid: boolean;
  driver: { name: string; phone: string; vehicleNo: string } | null;
  eta?: string;
};

export type Ticket = {
  id: string;
  issue: string;
  status: "In Progress" | "Resolved" | "Pending";
  updated: string;
};

export const CUSTOMER = { name: "Arun", mobile: "9840012345" };

export const bookings: Booking[] = [
  {
    id: "SART-88213",
    mobile: "9840012345",
    type: "Cargo / FTL",
    route: "Chennai → Bengaluru",
    pickup: "11 Dec 2026, 07:00 AM",
    vehicle: "14 ft closed truck",
    status: "Confirmed",
    dispatch: "Driver not assigned",
    fare: 18400,
    paid: true,
    driver: null,
  },
  {
    id: "SART-88190",
    mobile: "9840012345",
    type: "Cab",
    route: "Chennai Airport → T. Nagar",
    pickup: "06 Dec 2026, 09:15 PM",
    vehicle: "Sedan",
    status: "Completed",
    dispatch: "Trip completed",
    fare: 780,
    paid: true,
    driver: { name: "Murugan K", phone: "+91-98400-11223", vehicleNo: "TN 09 AB 4471" },
  },
  {
    id: "SART-88105",
    mobile: "9840012345",
    type: "Bus",
    route: "Chennai → Madurai",
    pickup: "02 Dec 2026, 10:30 PM",
    vehicle: "AC Sleeper",
    status: "Cancelled",
    dispatch: "Not applicable",
    fare: 1250,
    paid: true,
    driver: null,
  },
];

export const tickets: Ticket[] = [
  { id: "SRT-10024", issue: "Booking Not Confirmed", status: "In Progress", updated: "10 Dec 2026" },
  { id: "SRT-10023", issue: "Payment Issue", status: "Resolved", updated: "09 Dec 2026" },
  { id: "SRT-10022", issue: "Vehicle Change", status: "Pending", updated: "08 Dec 2026" },
];

export const faqs = [
  "Where can I check my booking status?",
  "How to request a refund?",
  "Who can I contact for support?",
  "Can I change my booking date?",
];
