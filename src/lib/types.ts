// All money is stored as whole numbers in thousandths of the main unit
// (for OMR that is exactly baisa). Never floats.
export type Baisa = number;

export type CurrencyCode = "OMR" | "AED" | "SAR" | "QAR" | "KWD" | "BHD" | "USD";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  area: string;
  address: string;
  notes: string;
};

export type Service = {
  id: string;
  name: string;
  pricing: "hourly" | "fixed";
  price: Baisa; // per hour, or per job when fixed
  minHours: number;
  active: boolean; // false = hidden from new bookings, kept on old ones
};

export type BookingStatus = "scheduled" | "completed" | "cancelled";

export type Booking = {
  id: string;
  customerId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD, business local time
  startHour: number; // e.g. 9.5 = 09:30
  hours: number;
  price: Baisa; // price agreed at booking time
  status: BookingStatus;
  notes: string;
  employeeIds: string[]; // empty = the whole business (solo operators)
  seriesId: string | null; // set on every visit of a recurring booking
};

export type PaymentMethod = "cash" | "transfer" | "card";

export type Payment = {
  id: string;
  bookingId: string;
  amount: Baisa;
  method: PaymentMethod;
  date: string;
};

export type Expense = {
  id: string;
  category: string;
  amount: Baisa;
  date: string;
  note: string;
};

export type Settings = {
  businessName: string;
  logoPath: string | null; // path in the "files" Storage bucket
  brandColor: string; // hex; every navy shade in the UI is derived from it
  docWarnDays: number; // flag staff documents this many days before expiry
  workingDays: boolean[]; // index 0 = Sunday
  dayStart: number;
  dayEnd: number;
  daysOff: string[]; // specific blocked dates
  monthlyTarget: Baisa;
  currency: CurrencyCode;
  lang: "en" | "ar";
  numerals: Numerals;
  // S10 online booking link (D33–D35)
  maxBookingsPerDay: number; // online bookings a day; 0 = no limit
  bookingLink: BookingLink | null; // null = the public booking page is off
};

/** S10: the public token visitors use, and the secret key only this browser holds. */
export type BookingLink = { token: string; ownerKey: string };

/** Digits used when the app is in Arabic: 123 or ١٢٣. English always uses 123. */
export type Numerals = "latn" | "arab";

export type PaymentState = "paid" | "partial" | "unpaid";

export type Employee = {
  id: string;
  name: string;
  phone: string;
  role: string;
  photoPath: string | null; // path in the "files" Storage bucket
};

export type DocType = "passport" | "visa" | "residentCard" | "labourCard" | "healthCard" | "drivingLicence" | "other";

export type EmployeeDocument = {
  id: string;
  employeeId: string;
  type: DocType;
  number: string;
  expiry: string; // YYYY-MM-DD
  filePath: string | null; // path in the "files" Storage bucket
  fileName: string | null;
};

export type DocStatus = "expired" | "expiring" | "valid";

/** Every record the dashboard holds for one business. */
export type BusinessData = {
  settings: Settings;
  customers: Customer[];
  services: Service[];
  employees: Employee[];
  bookings: Booking[];
  payments: Payment[];
  expenses: Expense[];
  documents: EmployeeDocument[];
};
