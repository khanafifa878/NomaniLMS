export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

const HIJRI_MONTHS_UR = [
  "محرم الحرام",
  "صفر المظفر",
  "ربیع الاول",
  "ربیع الثانی",
  "جمادی الاول",
  "جمادی الثانی",
  "رجب المرجب",
  "شعبان المعظم",
  "رمضان المبارک",
  "شوال المکرم",
  "ذوالقعدہ",
  "ذوالحجہ",
];

const GREGORIAN_MONTHS_UR = [
  "جنوری",
  "فروری",
  "مارچ",
  "اپریل",
  "مئی",
  "جون",
  "جولائی",
  "اگست",
  "ستمبر",
  "اکتوبر",
  "نومبر",
  "دسمبر",
];

const WEEKDAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];

const HIJRI_MONTHS_EN = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qadah",
  "Dhu al-Hijjah",
];

function julianDayNumber(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

// Calculated (tabular) Islamic calendar. It can differ from the sighted moon by a day,
// so the app lets people shift it with `adjustDays`.
export function toHijri(date: Date, adjustDays = 0): HijriDate {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate() + adjustDays);
  let l = julianDayNumber(local.getFullYear(), local.getMonth() + 1, local.getDate()) - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

export function toUrduDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export function formatHijriUrdu(date: HijriDate): string {
  return `${toUrduDigits(date.day)} ${HIJRI_MONTHS_UR[date.month - 1]} ${toUrduDigits(date.year)} ہجری`;
}

export function formatHijriEnglish(date: HijriDate): string {
  return `${date.day} ${HIJRI_MONTHS_EN[date.month - 1]} ${date.year} AH`;
}

export function formatGregorianUrdu(date: Date): string {
  return `${WEEKDAYS_UR[date.getDay()]}، ${toUrduDigits(date.getDate())} ${GREGORIAN_MONTHS_UR[date.getMonth()]} ${toUrduDigits(date.getFullYear())}`;
}