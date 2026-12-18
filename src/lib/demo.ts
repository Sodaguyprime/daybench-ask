// The sample business the whole app runs on: Brightside Home Services, a home-services
// company priced in US dollars. Its history and upcoming jobs are built relative to today,
// so the demo never looks stale.
//
// A few "story moments" are placed on purpose, because the suggested questions and the demo
// video rely on them (see docs/spec/02-product.md, "Demo data"):
// - regular customers who haven't booked in about 70 days
// - exactly two unpaid jobs and one part-paid job, all in the last two weeks
// - one expired visa, and one visa expiring in 9 days
// - the AC technician free next Thursday afternoon
import { localizeDemo } from "./demo-i18n";
import { addDays, isoDate, monthKey, parseDate } from "./format";
import type { Booking, BusinessData, Customer, DocType, Employee, EmployeeDocument, Expense, Payment, PaymentMethod, Service } from "./types";

/** Same seed, same demo: a small fast PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable UUID-shaped ids, one hex digit per kind of record. */
const uid = (kind: number, n: number) => `00000000-0000-4000-8${kind.toString(16)}00-${String(n).padStart(12, "0")}`;

/** Dollars to stored money (thousandths). */
const usd = (dollars: number) => Math.round(dollars * 1000);

const HISTORY_DAYS = 180;
const LAPSED_DAYS = 70;

/** The last day of the month after `today`'s, so the calendar is booked through all of next month. */
function endOfNextMonth(today: string) {
  const d = parseDate(today);
  return isoDate(new Date(d.getFullYear(), d.getMonth() + 2, 0));
}

type Trade = "cleaning" | "tech" | "handyman";
type ServiceDef = Omit<Service, "id" | "active"> & { trade: Trade; jobHours: number[] };

const SERVICES: ServiceDef[] = [
  { name: "Standard cleaning", pricing: "hourly", price: usd(40), minHours: 2, trade: "cleaning", jobHours: [2, 3, 3, 4] },
  { name: "Deep cleaning", pricing: "hourly", price: usd(55), minHours: 3, trade: "cleaning", jobHours: [3, 4, 5] },
  { name: "AC servicing", pricing: "fixed", price: usd(120), minHours: 1, trade: "tech", jobHours: [1.5] },
  { name: "Pest control", pricing: "fixed", price: usd(150), minHours: 2, trade: "tech", jobHours: [2] },
  { name: "Handyman", pricing: "hourly", price: usd(65), minHours: 1, trade: "handyman", jobHours: [1, 2, 2, 3] },
];

// [name, area, address, notes]
const CUSTOMERS: [string, string, string, string][] = [
  ["Henderson family", "Maple Heights", "14 Birch Lane", "Golden retriever, very friendly. Prefers mornings."],
  ["Priya Sharma", "Riverside", "220 River Rd, Apt 5B", "Gate code 4411."],
  ["Marcus Johnson", "Oak Park", "8 Elm Court", ""],
  ["Elena Rossi", "Lakeview", "51 Shoreline Dr", "Four AC units, two upstairs."],
  ["Amira Haddad", "Hillcrest", "302 Summit Ave", "Weekly regular, Mondays."],
  ["Daniel Kim", "Downtown", "9 Market St, Unit 12", "Pays by transfer."],
  ["Olivia Brown", "Westfield", "77 Meadow Way", "Call before arriving."],
  ["Noah Wilson", "Brookside", "16 Creek Rd", ""],
  ["Sofia Garcia", "Maple Heights", "3 Willow Bend", "Parking at the back."],
  ["James Taylor", "Riverside", "418 Harbor Blvd", "Office, after 4 pm only."],
  ["Chloe Martin", "Oak Park", "25 Acorn St", ""],
  ["Ethan Clark", "Lakeview", "60 Pier Ave", "Allergic to strong scents."],
  ["Grace Lee", "Hillcrest", "11 Ridge Rd", ""],
  ["Liam Walker", "Downtown", "140 Main St, Apt 3", "Buzz twice."],
  ["Hannah Scott", "Westfield", "92 Orchard Ln", ""],
  ["Lucas Young", "Brookside", "7 Mill Pond Rd", "Two cats, keep doors closed."],
  ["Mia Allen", "Maple Heights", "45 Cedar St", ""],
  ["Benjamin King", "Riverside", "301 Wharf St", ""],
  ["Ava Wright", "Oak Park", "19 Chestnut Ave", "Leaves key under the mat."],
  ["Samuel Green", "Lakeview", "88 Bayview Ter", ""],
  ["Zoe Adams", "Hillcrest", "6 Crest View", ""],
  ["Isaac Baker", "Downtown", "500 Center Plaza, Unit 21", "Concierge has a key."],
  ["Lily Nelson", "Westfield", "33 Field St", ""],
  ["Owen Carter", "Brookside", "12 Stone Bridge Rd", ""],
  ["Ella Mitchell", "Maple Heights", "70 Spruce Rd", "Prefers the same cleaner."],
  ["Jack Perez", "Riverside", "9 Ferry Ln", ""],
  ["Aria Roberts", "Oak Park", "58 Linden Pl", ""],
  ["Leo Turner", "Lakeview", "4 Lighthouse Rd", "Basement needs extra time."],
  ["Nora Phillips", "Hillcrest", "27 Highland Ave", ""],
  ["Henry Campbell", "Downtown", "88 Station Sq, Apt 9", ""],
  ["Layla Parker", "Westfield", "15 Prairie Ct", ""],
  ["Wyatt Evans", "Brookside", "39 Fern Hollow", ""],
  ["Ruby Edwards", "Maple Heights", "102 Aspen Dr", ""],
  ["Caleb Collins", "Riverside", "66 Dockside Way", "Small office, Fridays."],
  ["Stella Stewart", "Oak Park", "21 Magnolia St", ""],
  ["Julian Morris", "Lakeview", "13 Sandpiper Ln", ""],
  ["Violet Rogers", "Hillcrest", "8 Vista Rd", ""],
  ["Gabriel Reed", "Downtown", "250 Union St, Unit 4", ""],
  ["Hazel Cook", "Westfield", "44 Harvest Rd", ""],
  ["Miles Bell", "Brookside", "5 Pebble Path", "Old house, handle with care."],
];

/** Regulars who used to book often but haven't for a while: "who hasn't booked in 2 months?" */
const LAPSED = ["Elena Rossi", "Marcus Johnson"];
/** Booked every Monday as a series. */
const REGULAR = "Amira Haddad";

const EMPLOYEES: Omit<Employee, "id" | "photoPath">[] = [
  { name: "Sara Lopez", phone: "+1 555 0201", role: "Team lead" },
  { name: "Grace Okafor", phone: "+1 555 0202", role: "Cleaner" },
  { name: "Maya Chen", phone: "+1 555 0203", role: "Cleaner" },
  { name: "Ravi Patel", phone: "+1 555 0204", role: "AC technician" },
  { name: "Tom Becker", phone: "+1 555 0205", role: "Handyman" },
];

// [employee index, type, number, days from today until expiry]
const DOCUMENTS: [number, DocType, string, number][] = [
  [0, "passport", "584 211 093", 900],
  [0, "drivingLicence", "D402-7712-0", 210],
  [1, "passport", "A0921553", 1300],
  [1, "healthCard", "HC-44190", 22],
  [2, "passport", "E5530127", 640],
  [2, "visa", "V-2290184", -5],
  [3, "passport", "N8812045", 1100],
  [3, "visa", "V-3317702", 9],
  [3, "drivingLicence", "D518-3301-4", 330],
  [4, "passport", "C2207718", 750],
  [4, "drivingLicence", "D611-9054-2", 400],
];

// [category, amount, day of month, note]: monthly running costs.
const EXPENSES: [string, number, number, string][] = [
  ["Salary", usd(6800), 28, "Staff salaries"],
  ["Car", usd(650), 1, "Van lease"],
  ["Phone", usd(180), 1, "Phone plans"],
  ["Supplies", usd(420), 5, "Detergents, cloths, mops"],
  ["Equipment", usd(300), 10, "AC gas and filters"],
  ["Fuel", usd(520), 14, "Fuel"],
];

const DAY_START = 8;
const DAY_END = 18;
const METHODS: PaymentMethod[] = ["cash", "transfer", "card"];

/** The first Thursday after `today`. */
function nextThursday(today: string) {
  let d = addDays(today, 1);
  while (parseDate(d).getDay() !== 4) d = addDays(d, 1);
  return d;
}

/** The sample business as it stands on `today` (YYYY-MM-DD). */
export function demoData(today: string): BusinessData {
  const rand = rng(42);
  const pick = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

  const services: Service[] = SERVICES.map((s, i) => ({ id: uid(1, i + 1), name: s.name, pricing: s.pricing, price: s.price, minHours: s.minHours, active: true }));
  const customers: Customer[] = CUSTOMERS.map(([name, area, address, notes], i) => ({
    id: uid(2, i + 1),
    name,
    phone: `+1 555 01${String(i + 1).padStart(2, "0")}`,
    area,
    address,
    notes,
  }));
  const employees: Employee[] = EMPLOYEES.map((e, i) => ({ ...e, id: uid(3, i + 1), photoPath: null }));
  const documents: EmployeeDocument[] = DOCUMENTS.map(([emp, type, number, days], i) => ({
    id: uid(4, i + 1),
    employeeId: employees[emp].id,
    type,
    number,
    expiry: addDays(today, days),
    filePath: null,
    fileName: null,
  }));

  const [sara, grace, maya, ravi, tom] = employees.map((e) => e.id);
  const crews: { trade: Trade; staff: string[]; maxJobs: number }[] = [
    { trade: "cleaning", staff: [sara, grace], maxJobs: 2 },
    { trade: "cleaning", staff: [maya], maxJobs: 2 },
    { trade: "tech", staff: [ravi], maxJobs: 3 },
    { trade: "handyman", staff: [tom], maxJobs: 2 },
  ];
  const byName = (name: string) => customers.find((c) => c.name === name)!;
  const regular = byName(REGULAR);
  const lapsed = customers.filter((c) => LAPSED.includes(c.name));
  const everyone = customers.filter((c) => c !== regular);
  const active = everyone.filter((c) => !lapsed.includes(c));
  const seriesId = uid(9, 1);
  const dayOff = addDays(today, 9);
  const freeThursday = nextThursday(today);

  const bookings: Booking[] = [];
  const payments: Payment[] = [];

  const lastDay = endOfNextMonth(today);
  for (let offset = -HISTORY_DAYS; addDays(today, offset) <= lastDay; offset++) {
    const date = addDays(today, offset);
    const dow = parseDate(date).getDay();
    if (dow === 0 || dow === 6 || date === dayOff) continue; // weekend: Saturday and Sunday
    const future = offset > 0;
    // Lapsed regulars booked often until about 70 days ago, then stopped.
    const stillBooking = offset < -LAPSED_DAYS;
    let regularBooked = false;

    for (const crew of crews) {
      const defs = SERVICES.map((s, i) => [s, services[i]] as const).filter(([s]) => s.trade === crew.trade);
      let start = DAY_START + (rand() < 0.5 ? 0 : 0.5);
      // Fewer jobs further ahead: the calendar fills up as the week gets closer.
      const jobs = Math.floor(rand() * (crew.maxJobs + 1) * (future ? 0.75 : 1));
      const plan: { service: Service; def: ServiceDef; customer: Customer; series: boolean }[] = [];
      if (crew.trade === "cleaning" && dow === 1 && !regularBooked) {
        plan.push({ def: defs[0][0], service: defs[0][1], customer: regular, series: true });
        regularBooked = true;
      }
      for (let j = plan.length; j < Math.max(jobs, plan.length); j++) {
        const [def, service] = defs.length > 1 && rand() < 0.3 ? defs[1] : defs[0]; // deep clean / pest control now and then
        const customer = stillBooking && rand() < 0.15 ? pick(lapsed) : pick(active);
        plan.push({ def, service, customer, series: false });
      }

      // Next Thursday the AC technician only works mornings, so "who's free Thursday afternoon?" has an answer.
      const dayEnd = crew.trade === "tech" && date === freeThursday ? 12 : DAY_END;

      for (const { def, service, customer, series } of plan) {
        const hours = series ? 3 : pick(def.jobHours);
        if (start + hours > dayEnd) break;
        const price = service.pricing === "fixed" ? service.price : service.price * hours;
        const cancelled = offset < 0 && !series && rand() < 0.06;
        const done = offset < 0 || (offset === 0 && start < 12);
        const booking: Booking = {
          id: uid(5, bookings.length + 1),
          customerId: customer.id,
          serviceId: service.id,
          date,
          startHour: start,
          hours,
          price,
          status: cancelled ? "cancelled" : done ? "completed" : "scheduled",
          notes: "",
          employeeIds: crew.staff,
          seriesId: series ? seriesId : null,
        };
        bookings.push(booking);

        if (booking.status === "completed") {
          const paidOn = addDays(date, Math.min(-offset, Math.floor(rand() * 3)));
          const method = customer.name === "Daniel Kim" ? "transfer" : pick(METHODS);
          payments.push({ id: uid(6, payments.length + 1), bookingId: booking.id, amount: price, method, date: paidOn });
        }
        start += hours + (rand() < 0.5 ? 0.5 : 1); // travel time between jobs
      }
    }
  }

  // Everything is paid except a few recent jobs: two still owed in full and one paid half.
  const recent = bookings.filter((b) => b.status === "completed" && b.date >= addDays(today, -14) && b.seriesId === null);
  const owed = [recent.at(-2), recent.at(-6), recent.at(-9)].filter((b): b is Booking => !!b);
  owed.forEach((b, i) => {
    const p = payments.findIndex((x) => x.bookingId === b.id);
    if (i < 2) payments.splice(p, 1);
    else payments[p] = { ...payments[p], amount: Math.round(b.price / 2000) * 1000, method: "cash" };
  });

  const expenses: Expense[] = [];
  const thisMonth = monthKey(today);
  for (let m = 5; m >= 0; m--) {
    const d = parseDate(`${thisMonth}-01`);
    d.setMonth(d.getMonth() - m);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    for (const [category, amount, day, note] of EXPENSES) {
      const date = `${key}-${String(day).padStart(2, "0")}`;
      if (date <= today) expenses.push({ id: uid(7, expenses.length + 1), category, amount, date, note });
    }
  }

  return {
    settings: {
      businessName: "Brightside Home Services",
      logoPath: null,
      brandColor: "#030302",
      docWarnDays: 30,
      workingDays: [false, true, true, true, true, true, false],
      dayStart: DAY_START,
      dayEnd: DAY_END,
      daysOff: [dayOff],
      monthlyTarget: usd(15_000),
      currency: "USD",
      lang: "en",
      numerals: "latn",
      maxBookingsPerDay: 6,
      bookingLink: null,
    },
    customers,
    services,
    employees,
    bookings,
    payments,
    expenses,
    documents,
  };
}

// ---- Saved in this browser, so a visitor's changes survive a reload ----

const KEY = "daybench-ask-demo-v1"; // bump when the demo data's shape changes

/** The visitor's copy of the demo, or a fresh sample business. */
export function loadDemo(storage: Pick<Storage, "getItem">, today: string): BusinessData {
  try {
    const saved = storage.getItem(KEY);
    if (saved) {
      const data = JSON.parse(saved) as BusinessData;
      // S10 added settings: fill them in for demos saved before it.
      data.settings = Object.assign({ maxBookingsPerDay: 6, bookingLink: null }, data.settings);
      // Copies saved in Arabic before the sample had Arabic text get it now.
      return localizeDemo(data, data.settings.lang);
    }
  } catch {
    /* unreadable or storage blocked: start fresh */
  }
  return demoData(today);
}

export function saveDemo(storage: Pick<Storage, "setItem">, data: BusinessData) {
  try {
    storage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* full or blocked: changes just won't survive a reload */
  }
}

export function resetDemo(storage: Pick<Storage, "removeItem">) {
  try {
    storage.removeItem(KEY);
  } catch {
    /* blocked: nothing was saved anyway */
  }
}
