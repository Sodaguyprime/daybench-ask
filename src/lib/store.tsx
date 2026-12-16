"use client";

// The app's data layer. Daybench Ask is a demo: the data is the sample business
// from demo.ts, held in React state and saved in this browser on every change.
// There is no server and no database.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadDemo, resetDemo, saveDemo } from "./demo";
import { localizeDemo } from "./demo-i18n";
import { today } from "./format";
import { DEFAULT_BRAND_COLOR } from "./color";
import { applyBrand } from "./theme";
import type { Booking, BusinessData, Customer, Employee, EmployeeDocument, Expense, Payment, PaymentState, Service, Settings } from "./types";

// Language and currency are also kept on their own, so they survive a demo reset.
const PREFS_KEY = "prefs";
export function readPrefs(): Partial<Pick<Settings, "lang" | "currency">> {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
  } catch {
    return {};
  }
}
export function writePrefs(s: Pick<Settings, "lang" | "currency">) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ lang: s.lang, currency: s.currency }));
  } catch {
    /* storage blocked: preferences just won't persist */
  }
}

const newId = () => crypto.randomUUID();

type Data = BusinessData & {
  urls: Record<string, string>; // file path -> object URL for files picked this visit
};

const newPath = (folder: string, file: File) => {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "bin";
  return `${folder}/${newId()}.${ext}`;
};

function useStoreValue(initial: Data) {
  const [customers, setCustomers] = useState(initial.customers);
  const [services, setServices] = useState(initial.services);
  const [bookings, setBookings] = useState(initial.bookings);
  const [payments, setPayments] = useState(initial.payments);
  const [expenses, setExpenses] = useState(initial.expenses);
  const [employees, setEmployees] = useState(initial.employees);
  const [documents, setDocuments] = useState(initial.documents);
  const [settings, setSettings] = useState(initial.settings);
  const [urls, setUrls] = useState(initial.urls);

  // Every change is saved in this browser.
  useEffect(() => {
    saveDemo(localStorage, { settings, customers, services, employees, bookings, payments, expenses, documents });
  }, [settings, customers, services, employees, bookings, payments, expenses, documents]);

  // Keep <html lang/dir> in sync so the browser, screen readers and CSS see Arabic/RTL.
  useEffect(() => {
    document.documentElement.lang = settings.lang;
    document.documentElement.dir = settings.lang === "ar" ? "rtl" : "ltr";
    writePrefs(settings);
  }, [settings]);

  // Brand colour re-themes the primary buttons and active nav; CSS adjusts it per theme.
  useEffect(() => {
    applyBrand(settings.brandColor, DEFAULT_BRAND_COLOR);
  }, [settings.brandColor]);

  /** Picked files (photos, logo, documents) live only for this visit, as object URLs. */
  const preview = (path: string, file: File) => setUrls((u) => ({ ...u, [path]: URL.createObjectURL(file) }));

  const paidFor = (bookingId: string) =>
    payments.filter((p) => p.bookingId === bookingId).reduce((s, p) => s + p.amount, 0);

  const paymentState = (b: Booking): PaymentState => {
    const paid = paidFor(b.id);
    if (paid >= b.price) return "paid";
    return paid > 0 ? "partial" : "unpaid";
  };

  /** Money still owed on completed jobs. */
  const owedFor = (b: Booking) => (b.status === "completed" ? Math.max(0, b.price - paidFor(b.id)) : 0);

  const updateSettings = (patch: Partial<Omit<Settings, "logoPath">>) => {
    // A new language rewrites the sample business's own text too (names, services, notes).
    if (patch.lang && patch.lang !== settings.lang) {
      const next = localizeDemo({ settings, customers, services, employees, expenses }, patch.lang);
      setCustomers(next.customers);
      setServices(next.services);
      setEmployees(next.employees);
      setExpenses(next.expenses);
      patch = { businessName: next.settings.businessName, ...patch };
    }
    setSettings((s) => ({ ...s, ...patch }));
  };

  const updateBookings = (match: (b: Booking) => boolean, patch: Partial<Booking>) =>
    setBookings((xs) => xs.map((b) => (match(b) ? { ...b, ...patch } : b)));

  return {
    customers,
    services,
    bookings,
    payments,
    expenses,
    employees,
    documents,
    settings,
    paidFor,
    paymentState,
    owedFor,
    /** A link the browser can show for a logo or photo, or null. */
    fileUrl: (path: string | null) => (path ? (urls[path] ?? null) : null),
    /** Opens a file picked earlier in this visit in a new tab. */
    openFile: (path: string) => {
      const url = urls[path];
      if (url) window.open(url, "_blank", "noopener");
    },
    customer: (id: string) => customers.find((c) => c.id === id),
    service: (id: string) => services.find((s) => s.id === id),
    employee: (id: string) => employees.find((e) => e.id === id),

    addCustomer: (c: Omit<Customer, "id">) => {
      const created = { ...c, id: newId() };
      setCustomers((xs) => [...xs, created]);
      return created;
    },
    updateCustomer: (id: string, patch: Partial<Omit<Customer, "id">>) => {
      setCustomers((xs) => xs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    },
    /** Deletes a customer for good, with every booking and payment of theirs. */
    removeCustomer: (id: string) => {
      const gone = new Set(bookings.filter((b) => b.customerId === id).map((b) => b.id));
      setPayments((xs) => xs.filter((p) => !gone.has(p.bookingId)));
      setBookings((xs) => xs.filter((b) => b.customerId !== id));
      setCustomers((xs) => xs.filter((c) => c.id !== id));
    },

    addService: (s: Omit<Service, "id" | "active">) => {
      const created: Service = { ...s, id: newId(), active: true };
      setServices((xs) => [...xs, created]);
    },
    /** Changes a service. Bookings already made keep the price they were booked at. */
    updateService: (id: string, patch: Partial<Omit<Service, "id">>) => {
      setServices((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    },
    /** Deletes an unused service. One that has bookings is switched off instead, so history stays intact. */
    removeService: (id: string) => {
      if (bookings.some((b) => b.serviceId === id)) {
        setServices((xs) => xs.map((x) => (x.id === id ? { ...x, active: false } : x)));
      } else {
        setServices((xs) => xs.filter((x) => x.id !== id));
      }
    },

    /** One booking, or every visit of a series (pass a seriesId on each). Returns the new ids, so they can be undone. */
    addBookings: (bs: Omit<Booking, "id" | "status">[]) => {
      const created = bs.map((b) => ({ ...b, id: newId(), status: "scheduled" as const }));
      setBookings((xs) => [...xs, ...created]);
      return created.map((b) => b.id);
    },
    newSeriesId: newId,
    setBookingStatus: (id: string, status: Booking["status"]) => {
      updateBookings((b) => b.id === id, { status });
    },
    /** Cancels this visit and every later scheduled visit in its series. */
    cancelFromHere: (id: string) => {
      const from = bookings.find((b) => b.id === id);
      if (!from?.seriesId) return;
      const { seriesId, date } = from;
      updateBookings((b) => b.seriesId === seriesId && b.status === "scheduled" && b.date >= date, { status: "cancelled" });
    },
    setBookingEmployees: (id: string, employeeIds: string[]) => {
      updateBookings((b) => b.id === id, { employeeIds });
    },
    /** Reschedules or corrects one booking. */
    updateBooking: (id: string, patch: Partial<Pick<Booking, "serviceId" | "date" | "startHour" | "hours" | "price" | "notes" | "employeeIds">>) => {
      updateBookings((b) => b.id === id, patch);
    },
    /** Deletes a booking for good, with its payments. For mistakes; real cancellations use setBookingStatus. */
    removeBooking: (id: string) => {
      setPayments((xs) => xs.filter((p) => p.bookingId !== id));
      setBookings((xs) => xs.filter((b) => b.id !== id));
    },

    /** Returns the new payment's id, so the payment can be undone. */
    addPayment: (p: Omit<Payment, "id">) => {
      const created = { ...p, id: newId() };
      setPayments((xs) => [...xs, created]);
      return created.id;
    },
    removePayment: (id: string) => {
      setPayments((xs) => xs.filter((p) => p.id !== id));
    },
    /** Returns the new expense's id, so it can be undone. */
    addExpense: (e: Omit<Expense, "id">) => {
      const created = { ...e, id: newId() };
      setExpenses((xs) => [...xs, created]);
      return created.id;
    },
    removeExpense: (id: string) => {
      setExpenses((xs) => xs.filter((e) => e.id !== id));
    },

    addEmployee: (e: Omit<Employee, "id" | "photoPath">, photo?: File) => {
      const id = newId();
      const photoPath = photo ? newPath(`employees/${id}`, photo) : null;
      if (photo && photoPath) preview(photoPath, photo);
      const created: Employee = { ...e, id, photoPath };
      setEmployees((xs) => [...xs, created]);
    },
    updateEmployee: (id: string, patch: Partial<Omit<Employee, "id" | "photoPath">>) => {
      setEmployees((xs) => xs.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    },
    /** Deletes an employee for good, with their documents. Past bookings stay. */
    removeEmployee: (id: string) => {
      setDocuments((xs) => xs.filter((d) => d.employeeId !== id));
      setEmployees((xs) => xs.filter((e) => e.id !== id));
    },
    /** Replaces (or with null, removes) a staff photo. */
    setEmployeePhoto: (id: string, photo: File | null) => {
      const photoPath = photo ? newPath(`employees/${id}`, photo) : null;
      if (photo && photoPath) preview(photoPath, photo);
      setEmployees((xs) => xs.map((e) => (e.id === id ? { ...e, photoPath } : e)));
    },

    /** Adds a document, or updates the one with the same id (renewals). A new file replaces the old one. */
    saveDocument: (d: Omit<EmployeeDocument, "id" | "filePath" | "fileName"> & { id?: string }, file?: File) => {
      const existing = d.id ? documents.find((x) => x.id === d.id) : undefined;
      const id = existing?.id ?? newId();
      const filePath = file ? newPath(`documents/${d.employeeId}`, file) : (existing?.filePath ?? null);
      const fileName = file ? file.name : (existing?.fileName ?? null);
      if (file && filePath) preview(filePath, file);
      const saved: EmployeeDocument = { ...d, id, filePath, fileName };
      setDocuments((xs) => (existing ? xs.map((x) => (x.id === id ? saved : x)) : [...xs, saved]));
    },
    removeDocument: (id: string) => {
      setDocuments((xs) => xs.filter((x) => x.id !== id));
    },

    /** S10: adds bookings made on the public booking page (see importRequests), with any new customers. */
    importOnline: ({ customers: cs, bookings: bs }: { customers: Customer[]; bookings: Booking[] }) => {
      if (cs.length) setCustomers((xs) => [...xs, ...cs.filter((c) => !xs.some((x) => x.id === c.id))]);
      if (bs.length) setBookings((xs) => [...xs, ...bs.filter((b) => !xs.some((x) => x.id === b.id))]);
    },

    toggleDayOff: (date: string) =>
      updateSettings({
        daysOff: settings.daysOff.includes(date) ? settings.daysOff.filter((d) => d !== date) : [...settings.daysOff, date],
      }),
    updateSettings,
    /** Replaces (or with null, removes) the business logo. */
    setLogo: (logo: File | null) => {
      const logoPath = logo ? newPath("logo", logo) : null;
      if (logo && logoPath) preview(logoPath, logo);
      setSettings((s) => ({ ...s, logoPath }));
    },
  };
}

export type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

/**
 * Loads the visitor's copy of the sample business from this browser. The server can't read
 * localStorage, so it renders a light placeholder and the data appears after hydration.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists after mount
    setData({ ...loadDemo(localStorage, today()), urls: {} });
  }, []);

  if (!data) return <div className="min-h-screen bg-surface" aria-busy="true" />;
  return <ClientStore initial={data}>{children}</ClientStore>;
}

function ClientStore({ initial, children }: { initial: Data; children: ReactNode }) {
  const value = useStoreValue(initial);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** Throws away the visitor's changes and starts the sample business again. */
export function restartDemo() {
  resetDemo(localStorage);
  window.location.reload();
}
