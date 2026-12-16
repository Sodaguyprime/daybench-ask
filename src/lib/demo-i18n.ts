// The sample business in Arabic. demo.ts builds it in English; switching the language
// rewrites the sample's own text (names, services, roles, places, notes) to the other
// language. Text the owner typed or changed is left exactly as it is.
import type { Lang } from "./i18n";
import type { BusinessData } from "./types";

/** English sample text → Arabic. People keep their names, written in Arabic script. */
export const DEMO_AR: Record<string, string> = {
  // Business
  "Brightside Home Services": "برايتسايد للخدمات المنزلية",

  // Services and roles ("Handyman" is both)
  "Standard cleaning": "تنظيف عادي",
  "Deep cleaning": "تنظيف عميق",
  "AC servicing": "صيانة المكيفات",
  "Pest control": "مكافحة الحشرات",
  Handyman: "فني صيانة عامة",
  "Team lead": "قائدة الفريق",
  Cleaner: "عاملة تنظيف",
  "AC technician": "فني تكييف",

  // Staff
  "Sara Lopez": "سارة لوبيز",
  "Grace Okafor": "غريس أوكافور",
  "Maya Chen": "مايا تشين",
  "Ravi Patel": "رافي باتيل",
  "Tom Becker": "توم بيكر",

  // Customers
  "Henderson family": "عائلة هندرسون",
  "Priya Sharma": "بريا شارما",
  "Marcus Johnson": "ماركوس جونسون",
  "Elena Rossi": "إيلينا روسي",
  "Amira Haddad": "أميرة حداد",
  "Daniel Kim": "دانيال كيم",
  "Olivia Brown": "أوليفيا براون",
  "Noah Wilson": "نوح ويلسون",
  "Sofia Garcia": "صوفيا غارسيا",
  "James Taylor": "جيمس تايلور",
  "Chloe Martin": "كلوي مارتن",
  "Ethan Clark": "إيثان كلارك",
  "Grace Lee": "غريس لي",
  "Liam Walker": "ليام ووكر",
  "Hannah Scott": "هانا سكوت",
  "Lucas Young": "لوكاس يونغ",
  "Mia Allen": "ميا آلن",
  "Benjamin King": "بنجامين كينغ",
  "Ava Wright": "آفا رايت",
  "Samuel Green": "صامويل غرين",
  "Zoe Adams": "زوي آدامز",
  "Isaac Baker": "إسحاق بيكر",
  "Lily Nelson": "ليلي نيلسون",
  "Owen Carter": "أوين كارتر",
  "Ella Mitchell": "إيلا ميتشل",
  "Jack Perez": "جاك بيريز",
  "Aria Roberts": "آريا روبرتس",
  "Leo Turner": "ليو تيرنر",
  "Nora Phillips": "نورا فيليبس",
  "Henry Campbell": "هنري كامبل",
  "Layla Parker": "ليلى باركر",
  "Wyatt Evans": "وايت إيفانز",
  "Ruby Edwards": "روبي إدواردز",
  "Caleb Collins": "كالب كولينز",
  "Stella Stewart": "ستيلا ستيوارت",
  "Julian Morris": "جوليان موريس",
  "Violet Rogers": "فايوليت روجرز",
  "Gabriel Reed": "غابرييل ريد",
  "Hazel Cook": "هازل كوك",
  "Miles Bell": "مايلز بيل",

  // Areas
  "Maple Heights": "مرتفعات القيقب",
  Riverside: "ضفة النهر",
  "Oak Park": "حديقة البلوط",
  Lakeview: "إطلالة البحيرة",
  Hillcrest: "قمة التل",
  Downtown: "وسط المدينة",
  Westfield: "الحقل الغربي",
  Brookside: "ضفة الجدول",

  // Addresses
  "14 Birch Lane": "14 زقاق بيرش",
  "220 River Rd, Apt 5B": "220 طريق ريفر، شقة 5B",
  "8 Elm Court": "8 ساحة إلم",
  "51 Shoreline Dr": "51 شارع شورلاين",
  "302 Summit Ave": "302 جادة سميت",
  "9 Market St, Unit 12": "9 شارع ماركت، وحدة 12",
  "77 Meadow Way": "77 طريق ميدو",
  "16 Creek Rd": "16 طريق كريك",
  "3 Willow Bend": "3 منعطف ويلو",
  "418 Harbor Blvd": "418 بوليفارد هاربر",
  "25 Acorn St": "25 شارع إيكورن",
  "60 Pier Ave": "60 جادة بير",
  "11 Ridge Rd": "11 طريق ريدج",
  "140 Main St, Apt 3": "140 الشارع الرئيسي، شقة 3",
  "92 Orchard Ln": "92 زقاق أورتشارد",
  "7 Mill Pond Rd": "7 طريق ميل بوند",
  "45 Cedar St": "45 شارع سيدار",
  "301 Wharf St": "301 شارع وارف",
  "19 Chestnut Ave": "19 جادة تشيستنت",
  "88 Bayview Ter": "88 مدرّج باي فيو",
  "6 Crest View": "6 كرست فيو",
  "500 Center Plaza, Unit 21": "500 سنتر بلازا، وحدة 21",
  "33 Field St": "33 شارع فيلد",
  "12 Stone Bridge Rd": "12 طريق ستون بريدج",
  "70 Spruce Rd": "70 طريق سبروس",
  "9 Ferry Ln": "9 زقاق فيري",
  "58 Linden Pl": "58 ساحة ليندن",
  "4 Lighthouse Rd": "4 طريق لايت هاوس",
  "27 Highland Ave": "27 جادة هايلاند",
  "88 Station Sq, Apt 9": "88 ميدان ستيشن، شقة 9",
  "15 Prairie Ct": "15 ساحة براري",
  "39 Fern Hollow": "39 فيرن هولو",
  "102 Aspen Dr": "102 شارع أسبن",
  "66 Dockside Way": "66 طريق دوك سايد",
  "21 Magnolia St": "21 شارع ماغنوليا",
  "13 Sandpiper Ln": "13 زقاق ساندبايبر",
  "8 Vista Rd": "8 طريق فيستا",
  "250 Union St, Unit 4": "250 شارع يونيون، وحدة 4",
  "44 Harvest Rd": "44 طريق هارفست",
  "5 Pebble Path": "5 ممر بيبل",

  // Customer notes
  "Golden retriever, very friendly. Prefers mornings.": "لديهم كلب غولدن ريتريفر ودود جداً. يفضّلون الصباح.",
  "Gate code 4411.": "رمز البوابة 4411.",
  "Four AC units, two upstairs.": "أربعة مكيفات، اثنان في الطابق العلوي.",
  "Weekly regular, Mondays.": "عميلة أسبوعية دائمة، أيام الاثنين.",
  "Pays by transfer.": "يدفع بالتحويل.",
  "Call before arriving.": "اتصل قبل الوصول.",
  "Parking at the back.": "موقف السيارات في الخلف.",
  "Office, after 4 pm only.": "مكتب، بعد الساعة 4 مساءً فقط.",
  "Allergic to strong scents.": "لديه حساسية من الروائح القوية.",
  "Buzz twice.": "اضغط الجرس مرتين.",
  "Two cats, keep doors closed.": "قطتان، أبقِ الأبواب مغلقة.",
  "Leaves key under the mat.": "تترك المفتاح تحت الممسحة.",
  "Concierge has a key.": "المفتاح لدى موظف الاستقبال.",
  "Prefers the same cleaner.": "تفضّل عاملة التنظيف نفسها.",
  "Basement needs extra time.": "القبو يحتاج وقتاً إضافياً.",
  "Small office, Fridays.": "مكتب صغير، أيام الجمعة.",
  "Old house, handle with care.": "منزل قديم، يُرجى الحذر.",

  // Expense notes (categories are translated by their cat.* keys)
  "Staff salaries": "رواتب الموظفين",
  "Van lease": "إيجار الشاحنة",
  "Phone plans": "باقات الهاتف",
  "Detergents, cloths, mops": "منظفات وأقمشة وممسحات",
  "AC gas and filters": "غاز وفلاتر المكيفات",
  Fuel: "وقود",
};

/** Service names that read differently from the same English word elsewhere ("Handyman" the job, not the person). */
const SERVICES_AR: Record<string, string> = { ...DEMO_AR, Handyman: "أعمال الصيانة العامة" };

const reverse = (dict: Record<string, string>) => Object.fromEntries(Object.entries(dict).map(([en, ar]) => [ar, en]));
const DEMO_EN = reverse(DEMO_AR);
const SERVICES_EN = reverse(SERVICES_AR);

type Lists = Pick<BusinessData, "customers" | "services" | "employees" | "expenses"> & { settings: Pick<BusinessData["settings"], "businessName"> };

/**
 * The data with the sample's own text in `lang`. A value is only swapped when it is still
 * exactly the sample's text in the other language, so anything the owner typed stays.
 */
export function localizeDemo<T extends Lists>(data: T, lang: Lang): T {
  const dict = lang === "ar" ? DEMO_AR : DEMO_EN;
  const services = lang === "ar" ? SERVICES_AR : SERVICES_EN;
  const tr = (s: string, d = dict) => d[s] ?? s;
  return {
    ...data,
    settings: { ...data.settings, businessName: tr(data.settings.businessName) },
    services: data.services.map((s) => ({ ...s, name: tr(s.name, services) })),
    employees: data.employees.map((e) => ({ ...e, name: tr(e.name), role: e.role && tr(e.role) })),
    customers: data.customers.map((c) => ({ ...c, name: tr(c.name), area: tr(c.area), address: tr(c.address), notes: tr(c.notes) })),
    expenses: data.expenses.map((x) => ({ ...x, note: tr(x.note) })),
  };
}
