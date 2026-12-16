// Demo data for the Nomani LMS. Development only. Safe to run more than once.
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/password";
import {
  BatchStatus,
  CourseLevel,
  CourseStatus,
  DeliveryMode,
  DurationUnit,
  EnrollmentStatus,
  Gender,
  UserRole,
  UserStatus,
} from "../generated/prisma/client";

const STUDENT_PASSWORD = "Student@12345";
const TEACHER_PASSWORD = "Teacher@12345";

const DAY = 86_400_000;
const pad = (n: number, width = 2) => String(n).padStart(width, "0");
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const thumb = (slug: string) => `https://picsum.photos/seed/${slug}/800/450`;
const avatar = (first: string, last: string) =>
  `https://ui-avatars.com/api/?name=${first}+${last}&background=047857&color=ffffff&size=256`;

// ---------- Categories and centers ----------
const categories = [
  { name: "Quraan", slug: "quraan", description: "Quran recitation, Tajweed and translation courses.", sortOrder: 1 },
  { name: "Hifz Programs", slug: "hifz-programs", description: "Structured Quran memorization and revision programs.", sortOrder: 2 },
  { name: "Arabic Language", slug: "arabic-language", description: "Spoken Arabic and classical grammar.", sortOrder: 3 },
  { name: "Fiqh and Hadith", slug: "fiqh-and-hadith", description: "Practical Islamic jurisprudence and Hadith studies.", sortOrder: 4 },
  { name: "Islamic Studies", slug: "islamic-studies", description: "Seerah, creed and daily practice.", sortOrder: 5 },
  { name: "Kids Madrasa", slug: "kids-madrasa", description: "Foundation courses designed for children.", sortOrder: 6 },
];

const centers = [
  { code: "PAL-01", name: "Palghar Main Campus", addressLine: "Station Road, Near Jama Masjid", city: "Palghar", state: "Maharashtra", postalCode: "401404", phone: "+912525000101" },
  { code: "BOI-01", name: "Boisar Center", addressLine: "Tarapur Road, Opposite Bus Depot", city: "Boisar", state: "Maharashtra", postalCode: "401501", phone: "+912525000102" },
  { code: "VAS-01", name: "Vasai Center", addressLine: "Vasai Road West, Near Market", city: "Vasai", state: "Maharashtra", postalCode: "401202", phone: "+912525000103" },
];

// ---------- People ----------
const teachers = [
  { firstName: "Abdullah", lastName: "Siddiqui", gender: Gender.MALE, qualification: "Alim Course, Hafiz-e-Quran", specialization: "Tajweed and Qiraat", experienceYears: 12, bio: "Teaches Tajweed with a focus on correct articulation of letters and fluent recitation." },
  { firstName: "Maryam", lastName: "Qureshi", gender: Gender.FEMALE, qualification: "Alimah Course, B.Ed", specialization: "Noorani Qaida and children", experienceYears: 8, bio: "Patient teacher who makes the first steps of Quran reading enjoyable for children." },
  { firstName: "Yusuf", lastName: "Ansari", gender: Gender.MALE, qualification: "Hafiz-e-Quran, Alim Course", specialization: "Hifz and revision", experienceYears: 15, bio: "Has guided many students to complete Hifz with strong revision habits." },
  { firstName: "Fatima", lastName: "Sheikh", gender: Gender.FEMALE, qualification: "M.A. Arabic", specialization: "Spoken Arabic", experienceYears: 9, bio: "Teaches practical Arabic for conversation and understanding the Quran." },
  { firstName: "Ibrahim", lastName: "Khan", gender: Gender.MALE, qualification: "Mufti Course", specialization: "Fiqh and Hadith", experienceYears: 11, bio: "Explains everyday rulings of worship clearly with evidence from Quran and Sunnah." },
  { firstName: "Zainab", lastName: "Patel", gender: Gender.FEMALE, qualification: "Alimah Course", specialization: "Quran translation and tafseer", experienceYears: 7, bio: "Helps students understand the meaning of the Quran in simple Urdu." },
  { firstName: "Imran", lastName: "Shaikh", gender: Gender.MALE, qualification: "Alim Course, M.A. Islamic Studies", specialization: "Seerah and Aqeedah", experienceYears: 10, bio: "Brings the life of the Prophet to life through stories and lessons." },
  { firstName: "Aisha", lastName: "Mulla", gender: Gender.FEMALE, qualification: "Hafizah, Alimah Course", specialization: "Hifz for girls", experienceYears: 6, bio: "Supports girls through every stage of Quran memorization." },
  { firstName: "Bilal", lastName: "Dalvi", gender: Gender.MALE, qualification: "Alim Course, Diploma in Arabic", specialization: "Arabic grammar (Nahw)", experienceYears: 13, bio: "Makes classical Arabic grammar logical and easy to apply." },
  { firstName: "Khadija", lastName: "Memon", gender: Gender.FEMALE, qualification: "Alimah Course", specialization: "Fiqh for women", experienceYears: 5, bio: "Teaches practical fiqh for sisters in a warm, supportive class." },
];

const boyNames = ["Ahmed", "Omar", "Hamza", "Zaid", "Ayaan", "Rayyan", "Saad", "Faiz", "Danish", "Arman", "Kabir", "Rehan", "Tariq", "Adnan", "Mustafa"];
const girlNames = ["Aaliyah", "Sana", "Hiba", "Iqra", "Ruqayya", "Safiya", "Hana", "Alina", "Nabeela", "Zoya", "Mahira", "Amna", "Rida", "Laiba", "Samira"];
const lastNames = ["Khan", "Shaikh", "Ansari", "Qureshi", "Sayyed", "Pathan", "Mulla", "Patel", "Memon", "Dalvi"];
const towns = [
  { city: "Palghar", postalCode: "401404" },
  { city: "Boisar", postalCode: "401501" },
  { city: "Vasai", postalCode: "401202" },
  { city: "Dahanu", postalCode: "401601" },
  { city: "Virar", postalCode: "401303" },
];

const students = Array.from({ length: 30 }, (_, i) => {
  const male = i % 2 === 0;
  const first = male ? boyNames[i / 2] : girlNames[(i - 1) / 2];
  const last = lastNames[(i * 3 + 1) % lastNames.length];
  return { first, last, gender: male ? Gender.MALE : Gender.FEMALE, index: i, town: towns[i % towns.length] };
});

// ---------- Courses ----------
interface CourseSeed {
  slug: string;
  title: string;
  category: string;
  level: CourseLevel;
  language: string;
  durationValue: number;
  durationUnit: DurationUnit;
  feePaise: number;
  status: CourseStatus;
  featured?: boolean;
  short: string;
  description: string;
}

const courses: CourseSeed[] = [
  { slug: "advanced-tajweed-makharij", title: "Advanced Tajweed and Makharij", category: "quraan", level: CourseLevel.ADVANCED, language: "ur", durationValue: 6, durationUnit: DurationUnit.MONTHS, feePaise: 450000, status: CourseStatus.PUBLISHED, featured: true, short: "Perfect your recitation with detailed rules of Tajweed and letter articulation.", description: "A detailed course on the points of articulation, characteristics of letters and advanced rules of Tajweed. Students practise live recitation with personal feedback in every class." },
  { slug: "noorani-qaida-for-kids", title: "Noorani Qaida for Kids", category: "kids-madrasa", level: CourseLevel.BEGINNER, language: "ur", durationValue: 3, durationUnit: DurationUnit.MONTHS, feePaise: 150000, status: CourseStatus.PUBLISHED, featured: true, short: "A gentle first step into Quran reading for young children.", description: "Children learn Arabic letters, vowels and joining rules through games, repetition and short daily practice. Parents receive a weekly progress update." },
  { slug: "quran-reading-with-translation", title: "Quran Reading with Translation", category: "quraan", level: CourseLevel.INTERMEDIATE, language: "ur", durationValue: 4, durationUnit: DurationUnit.MONTHS, feePaise: 300000, status: CourseStatus.PUBLISHED, short: "Read and understand the Quran with Urdu translation.", description: "Study selected chapters with word-by-word meaning and Urdu translation. Each class combines recitation practice with reflection on the message of the verses." },
  { slug: "hifz-foundation-program", title: "Hifz Foundation Program", category: "hifz-programs", level: CourseLevel.BEGINNER, language: "ur", durationValue: 12, durationUnit: DurationUnit.MONTHS, feePaise: 900000, status: CourseStatus.PUBLISHED, featured: true, short: "A structured one-year path to begin memorizing the Quran.", description: "A daily schedule of new lesson, recent revision and old revision, guided by an experienced Hafiz. Monthly assessments keep every student on track." },
  { slug: "hifz-muraja-revision-program", title: "Hifz Revision (Muraja'ah) Program", category: "hifz-programs", level: CourseLevel.INTERMEDIATE, language: "ur", durationValue: 6, durationUnit: DurationUnit.MONTHS, feePaise: 400000, status: CourseStatus.PUBLISHED, short: "Strengthen and retain what you have memorized.", description: "A revision circle for students who have memorized portions of the Quran. Includes paired revision, weekly tests and techniques to prevent forgetting." },
  { slug: "spoken-arabic-level-1", title: "Spoken Arabic Level 1", category: "arabic-language", level: CourseLevel.BEGINNER, language: "ar", durationValue: 4, durationUnit: DurationUnit.MONTHS, feePaise: 350000, status: CourseStatus.PUBLISHED, short: "Start speaking everyday Arabic with confidence.", description: "Learn greetings, common phrases and sentence building through dialogue practice. No prior Arabic knowledge is needed." },
  { slug: "arabic-grammar-nahw-essentials", title: "Arabic Grammar (Nahw) Essentials", category: "arabic-language", level: CourseLevel.INTERMEDIATE, language: "ur", durationValue: 6, durationUnit: DurationUnit.MONTHS, feePaise: 380000, status: CourseStatus.PUBLISHED, short: "Understand the structure of Arabic sentences.", description: "Covers nouns, verbs, particles and sentence analysis with many examples from the Quran. Ideal for students who want to understand texts directly." },
  { slug: "fiqh-of-salah-and-taharah", title: "Fiqh of Salah and Taharah", category: "fiqh-and-hadith", level: CourseLevel.BEGINNER, language: "ur", durationValue: 12, durationUnit: DurationUnit.WEEKS, feePaise: 120000, status: CourseStatus.PUBLISHED, short: "Learn the rulings of purification and prayer step by step.", description: "A practical course on wudu, ghusl and the prayer with its conditions, pillars and common mistakes. Includes live demonstrations and a question and answer session." },
  { slug: "forty-hadith-study-circle", title: "Forty Hadith Study Circle", category: "fiqh-and-hadith", level: CourseLevel.INTERMEDIATE, language: "ur", durationValue: 16, durationUnit: DurationUnit.WEEKS, feePaise: 200000, status: CourseStatus.PUBLISHED, short: "Study the collection of forty Hadith with explanation.", description: "Each week one Hadith is studied with its background, explanation and lessons for daily life. Students memorize the text and discuss its practical use." },
  { slug: "seerah-of-the-prophet", title: "Seerah of the Prophet (peace be upon him)", category: "islamic-studies", level: CourseLevel.BEGINNER, language: "ur", durationValue: 6, durationUnit: DurationUnit.MONTHS, feePaise: 250000, status: CourseStatus.PUBLISHED, featured: true, short: "A journey through the blessed life of the Prophet.", description: "Follow the life of the Prophet from birth to the final days in Madinah. Lessons connect events with guidance for our own lives." },
  { slug: "aqeedah-basics", title: "Islamic Creed (Aqeedah) Basics", category: "islamic-studies", level: CourseLevel.BEGINNER, language: "ur", durationValue: 8, durationUnit: DurationUnit.WEEKS, feePaise: 100000, status: CourseStatus.DRAFT, short: "Learn the foundations of Islamic belief.", description: "An introduction to the six articles of faith with simple explanations and evidence. This course is still being prepared." },
  { slug: "dua-and-daily-adhkar", title: "Dua and Daily Adhkar Workshop", category: "islamic-studies", level: CourseLevel.BEGINNER, language: "ur", durationValue: 2, durationUnit: DurationUnit.WEEKS, feePaise: 50000, status: CourseStatus.ARCHIVED, short: "Memorize essential supplications for the day.", description: "A short workshop on morning and evening adhkar and supplications for daily situations. No longer offered." },
];

// ---------- Batches ----------
interface BatchSeed {
  code: string;
  course: string;
  name: string;
  mode: DeliveryMode;
  center: string | null;
  start: string;
  end: string;
  capacity: number | null;
  status: BatchStatus;
  open: boolean;
  notes: string;
  teachers: number[];
  fill: number;
  plan?: "full" | "nearFull";
  feeOverride?: number;
}

const B = BatchStatus;
const M = DeliveryMode;
const batches: BatchSeed[] = [
  { code: "DEMO-B01", course: "tajweed-for-beginner", name: "Evening Batch - Jan 2027", mode: M.ONLINE, center: null, start: "2027-01-18", end: "2027-04-12", capacity: 25, status: B.UPCOMING, open: true, notes: "Mon, Wed, Fri - 8:00 PM to 9:00 PM IST", teachers: [0], fill: 8, feeOverride: 120000 },
  { code: "DEMO-B02", course: "tajweed-for-beginner", name: "Weekend Batch - Nov 2026", mode: M.OFFLINE, center: "PAL-01", start: "2026-11-07", end: "2027-02-06", capacity: 15, status: B.ONGOING, open: false, notes: "Sat and Sun - 10:00 AM to 12:00 PM", teachers: [0, 5], fill: 12 },
  { code: "DEMO-B03", course: "advanced-tajweed-makharij", name: "Advanced Tajweed - Morning", mode: M.HYBRID, center: "PAL-01", start: "2027-01-10", end: "2027-06-27", capacity: 20, status: B.UPCOMING, open: true, notes: "Sun - 8:00 AM to 10:00 AM, plus online practice on Thu", teachers: [0], fill: 6 },
  { code: "DEMO-B04", course: "noorani-qaida-for-kids", name: "Kids Batch A - Afternoon", mode: M.OFFLINE, center: "BOI-01", start: "2026-12-01", end: "2027-02-28", capacity: 12, status: B.ONGOING, open: true, notes: "Mon to Fri - 4:00 PM to 5:00 PM", teachers: [1], fill: 11, plan: "nearFull" },
  { code: "DEMO-B05", course: "noorani-qaida-for-kids", name: "Kids Batch B - Evening", mode: M.OFFLINE, center: "PAL-01", start: "2027-01-05", end: "2027-03-31", capacity: 12, status: B.UPCOMING, open: true, notes: "Mon to Fri - 5:30 PM to 6:30 PM", teachers: [1], fill: 5 },
  { code: "DEMO-B06", course: "quran-reading-with-translation", name: "Urdu Translation - Weekday", mode: M.ONLINE, center: null, start: "2026-10-05", end: "2027-01-29", capacity: 30, status: B.ONGOING, open: true, notes: "Mon to Thu - 9:00 PM to 10:00 PM IST", teachers: [5], fill: 20 },
  { code: "DEMO-B07", course: "quran-reading-with-translation", name: "Ramadan Preparation Batch", mode: M.ONLINE, center: null, start: "2027-02-01", end: "2027-04-30", capacity: null, status: B.UPCOMING, open: true, notes: "Sat and Sun - 7:00 PM to 8:30 PM IST. Unlimited seats.", teachers: [5, 0], fill: 8 },
  { code: "DEMO-B08", course: "hifz-foundation-program", name: "Hifz Foundation - Boys", mode: M.OFFLINE, center: "VAS-01", start: "2027-01-03", end: "2027-12-30", capacity: 10, status: B.UPCOMING, open: true, notes: "Daily after Fajr and after Asr", teachers: [2], fill: 6 },
  { code: "DEMO-B09", course: "hifz-foundation-program", name: "Hifz Foundation - Girls", mode: M.OFFLINE, center: "PAL-01", start: "2027-01-03", end: "2027-12-30", capacity: 10, status: B.UPCOMING, open: true, notes: "Daily 9:00 AM to 12:00 PM", teachers: [7], fill: 7 },
  { code: "DEMO-B10", course: "hifz-muraja-revision-program", name: "Revision Circle - Fajr", mode: M.OFFLINE, center: "BOI-01", start: "2026-09-01", end: "2027-02-28", capacity: 15, status: B.ONGOING, open: false, notes: "Daily after Fajr prayer", teachers: [2], fill: 9 },
  { code: "DEMO-B11", course: "spoken-arabic-level-1", name: "Spoken Arabic - Weekend", mode: M.ONLINE, center: null, start: "2027-01-16", end: "2027-05-29", capacity: 25, status: B.UPCOMING, open: true, notes: "Sat - 6:00 PM to 8:00 PM IST", teachers: [3], fill: 10 },
  { code: "DEMO-B12", course: "spoken-arabic-level-1", name: "Spoken Arabic - Intensive", mode: M.HYBRID, center: "PAL-01", start: "2026-06-01", end: "2026-11-30", capacity: 20, status: B.COMPLETED, open: false, notes: "Mon to Thu - 6:00 PM to 7:30 PM", teachers: [3], fill: 14 },
  { code: "DEMO-B13", course: "arabic-grammar-nahw-essentials", name: "Nahw Essentials - Evening", mode: M.ONLINE, center: null, start: "2026-12-07", end: "2027-05-31", capacity: 20, status: B.ONGOING, open: true, notes: "Tue and Thu - 9:00 PM to 10:00 PM IST", teachers: [8], fill: 9 },
  { code: "DEMO-B14", course: "fiqh-of-salah-and-taharah", name: "Fiqh of Salah - Sisters", mode: M.ONLINE, center: null, start: "2027-01-09", end: "2027-03-27", capacity: 30, status: B.UPCOMING, open: true, notes: "Sat - 3:00 PM to 4:30 PM IST", teachers: [9], fill: 12 },
  { code: "DEMO-B15", course: "fiqh-of-salah-and-taharah", name: "Fiqh of Salah - Brothers", mode: M.OFFLINE, center: "VAS-01", start: "2027-01-10", end: "2027-03-28", capacity: 30, status: B.UPCOMING, open: true, notes: "Sun - 10:00 AM to 11:30 AM", teachers: [4], fill: 8 },
  { code: "DEMO-B16", course: "forty-hadith-study-circle", name: "Hadith Circle - Weekend", mode: M.HYBRID, center: "BOI-01", start: "2026-10-17", end: "2027-01-30", capacity: 18, status: B.ONGOING, open: true, notes: "Sat - 5:00 PM to 6:30 PM", teachers: [4, 6], fill: 11 },
  { code: "DEMO-B17", course: "forty-hadith-study-circle", name: "Hadith Circle - Pilot", mode: M.ONLINE, center: null, start: "2026-12-20", end: "2027-02-20", capacity: 10, status: B.CANCELLED, open: false, notes: "Cancelled due to low enrollment", teachers: [6], fill: 3 },
  { code: "DEMO-B18", course: "seerah-of-the-prophet", name: "Seerah - Evening", mode: M.ONLINE, center: null, start: "2027-01-12", end: "2027-06-29", capacity: 40, status: B.UPCOMING, open: true, notes: "Tue - 9:00 PM to 10:00 PM IST", teachers: [6], fill: 15 },
  { code: "DEMO-B19", course: "seerah-of-the-prophet", name: "Seerah - Weekend Offline", mode: M.OFFLINE, center: "PAL-01", start: "2026-08-02", end: "2026-11-29", capacity: 25, status: B.COMPLETED, open: false, notes: "Sun - 4:00 PM to 5:30 PM", teachers: [6], fill: 18 },
  { code: "DEMO-B20", course: "noorani-qaida-for-kids", name: "Kids Batch C - Small Group", mode: M.OFFLINE, center: "VAS-01", start: "2026-12-14", end: "2027-03-10", capacity: 4, status: B.ONGOING, open: true, notes: "Mon to Fri - 3:00 PM to 4:00 PM", teachers: [1], fill: 4, plan: "full" },
];

// ---------- Helpers ----------
function enrollmentStatus(batch: BatchSeed, j: number): EnrollmentStatus {
  if (batch.status === B.CANCELLED) return EnrollmentStatus.CANCELLED;
  if (batch.plan === "full") return EnrollmentStatus.ACTIVE;
  if (batch.plan === "nearFull") return j === batch.fill - 1 ? EnrollmentStatus.PENDING : EnrollmentStatus.ACTIVE;
  if (batch.status === B.COMPLETED) return j % 6 === 5 ? EnrollmentStatus.CANCELLED : EnrollmentStatus.COMPLETED;
  if (j % 7 === 3) return EnrollmentStatus.PENDING;
  if (j % 9 === 8) return EnrollmentStatus.CANCELLED;
  return EnrollmentStatus.ACTIVE;
}

function dbHost(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? "").host;
  } catch {
    return "unknown";
  }
}

async function ensureTeacher(index: number, hash: string): Promise<string> {
  const t = teachers[index];
  const email = `teacher${pad(index + 1)}@example.com`;
  const found = await prisma.user.findUnique({ where: { email }, select: { teacherProfile: { select: { id: true } } } });
  if (found?.teacherProfile) return found.teacherProfile.id;

  const created = await prisma.user.create({
    data: {
      email,
      phone: `+91982000${pad(index + 1, 4)}`,
      passwordHash: hash,
      mustChangePassword: false,
      role: UserRole.TEACHER,
      status: UserStatus.ACTIVE,
      firstName: t.firstName,
      lastName: t.lastName,
      avatarUrl: avatar(t.firstName, t.lastName),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      teacherProfile: {
        create: {
          employeeCode: `NIT-D${pad(index + 1)}`,
          qualification: t.qualification,
          specialization: t.specialization,
          bio: t.bio,
          experienceYears: t.experienceYears,
          joinedOn: day(`${2024 - Math.min(t.experienceYears, 6)}-06-01`),
        },
      },
    },
    select: { teacherProfile: { select: { id: true } } },
  });
  if (!created.teacherProfile) throw new Error("Teacher profile was not created");
  return created.teacherProfile.id;
}

async function ensureStudent(s: (typeof students)[number], hash: string): Promise<string> {
  const email = `student${pad(s.index + 1)}@example.com`;
  const found = await prisma.user.findUnique({ where: { email }, select: { studentProfile: { select: { id: true } } } });
  if (found?.studentProfile) return found.studentProfile.id;

  const year = 2006 + ((s.index * 7) % 12);
  const created = await prisma.user.create({
    data: {
      email,
      phone: `+91983000${pad(s.index + 1, 4)}`,
      passwordHash: hash,
      mustChangePassword: false,
      role: UserRole.STUDENT,
      status: UserStatus.ACTIVE,
      firstName: s.first,
      lastName: s.last,
      avatarUrl: avatar(s.first, s.last),
      emailVerifiedAt: new Date(),
      studentProfile: {
        create: {
          studentCode: `NIS-26-${900001 + s.index}`,
          dateOfBirth: new Date(Date.UTC(year, s.index % 12, 1 + ((s.index * 5) % 27))),
          gender: s.gender,
          guardianName: `${s.index % 2 === 0 ? "Mohammed" : "Rukhsana"} ${s.last}`,
          guardianPhone: `+91984000${pad(s.index + 1, 4)}`,
          addressLine: `${10 + s.index}, Gulshan Colony`,
          city: s.town.city,
          state: "Maharashtra",
          postalCode: s.town.postalCode,
        },
      },
    },
    select: { studentProfile: { select: { id: true } } },
  });
  if (!created.studentProfile) throw new Error("Student profile was not created");
  return created.studentProfile.id;
}

// ---------- Main ----------
async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to add demo data in production");
  console.log(`Database host: ${dbHost()}`);

  const studentHash = await hashPassword(STUDENT_PASSWORD);
  const teacherHash = await hashPassword(TEACHER_PASSWORD);

  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const existing = await prisma.category.findFirst({ where: { OR: [{ slug: c.slug }, { name: c.name }] }, select: { id: true } });
    const row = existing ?? (await prisma.category.create({ data: c, select: { id: true } }));
    categoryIds.set(c.slug, row.id);
  }

  const centerIds = new Map<string, string>();
  for (const c of centers) {
    const existing = await prisma.center.findUnique({ where: { code: c.code }, select: { id: true } });
    const row = existing ?? (await prisma.center.create({ data: c, select: { id: true } }));
    centerIds.set(c.code, row.id);
  }

  const teacherIds: string[] = [];
  for (let i = 0; i < teachers.length; i++) teacherIds.push(await ensureTeacher(i, teacherHash));

  const studentIds: string[] = [];
  for (const s of students) studentIds.push(await ensureStudent(s, studentHash));

  const courseInfo = new Map<string, { id: string; feePaise: number }>();
  for (const c of courses) {
    const existing = await prisma.course.findUnique({ where: { slug: c.slug }, select: { id: true, feePaise: true } });
    const categoryId = categoryIds.get(c.category);
    if (!categoryId) throw new Error(`Missing category ${c.category}`);
    const row =
      existing ??
      (await prisma.course.create({
        data: {
          categoryId,
          title: c.title,
          slug: c.slug,
          shortDescription: c.short,
          description: c.description,
          thumbnailUrl: thumb(c.slug),
          level: c.level,
          language: c.language,
          durationValue: c.durationValue,
          durationUnit: c.durationUnit,
          feePaise: c.feePaise,
          status: c.status,
          isFeatured: c.featured ?? false,
          publishedAt: c.status === CourseStatus.DRAFT ? null : new Date(Date.now() - 40 * DAY),
        },
        select: { id: true, feePaise: true },
      }));
    courseInfo.set(c.slug, row);
  }

  // The course created earlier by hand: add a thumbnail and a fee where they are missing.
  const manual = await prisma.course.findUnique({ where: { slug: "tajweed-for-beginner" }, select: { id: true, feePaise: true } });
  if (manual) {
    await prisma.course.updateMany({
      where: { id: manual.id, thumbnailUrl: null },
      data: { thumbnailUrl: thumb("tajweed-for-beginner"), shortDescription: "Learn the basic rules of Tajweed from the very start." },
    });
    if (manual.feePaise === 0) await prisma.course.update({ where: { id: manual.id }, data: { feePaise: 150000 } });
    const fresh = await prisma.course.findUnique({ where: { id: manual.id }, select: { id: true, feePaise: true } });
    if (fresh) courseInfo.set("tajweed-for-beginner", fresh);
  }

  let enrollmentsAdded = 0;
  for (let b = 0; b < batches.length; b++) {
    const batch = batches[b];
    const course = courseInfo.get(batch.course);
    if (!course) throw new Error(`Missing course ${batch.course}`);

    const existing = await prisma.batch.findUnique({ where: { code: batch.code }, select: { id: true } });
    const row =
      existing ??
      (await prisma.batch.create({
        data: {
          courseId: course.id,
          centerId: batch.center ? (centerIds.get(batch.center) ?? null) : null,
          code: batch.code,
          name: batch.name,
          mode: batch.mode,
          startDate: day(batch.start),
          endDate: day(batch.end),
          capacity: batch.capacity,
          feePaiseOverride: batch.feeOverride ?? null,
          status: batch.status,
          enrollmentOpen: batch.open,
          scheduleNotes: batch.notes,
        },
        select: { id: true },
      }));

    await prisma.batchTeacher.createMany({
      data: batch.teachers.map((teacherIndex, position) => ({
        batchId: row.id,
        teacherId: teacherIds[teacherIndex],
        isPrimary: position === 0,
      })),
      skipDuplicates: true,
    });

    const fee = batch.feeOverride ?? course.feePaise;
    const firstStudent = (b * 7) % studentIds.length;
    for (let j = 0; j < batch.fill; j++) {
      const studentId = studentIds[(firstStudent + j) % studentIds.length];
      const found = await prisma.enrollment.findUnique({
        where: { studentId_batchId: { studentId, batchId: row.id } },
        select: { id: true },
      });
      if (found) continue;

      const status = enrollmentStatus(batch, j);
      const enrolledAt = new Date(day(batch.start).getTime() - (20 + j) * DAY);
      const keepsDiscount = status === EnrollmentStatus.ACTIVE || status === EnrollmentStatus.COMPLETED;
      const discountPaise = keepsDiscount && j % 5 === 2 ? Math.round((fee * 0.1) / 100) * 100 : 0;
      const cancelReasons = ["Moved to another city", "Schedule clash", "Personal reasons"];

      await prisma.enrollment.create({
        data: {
          studentId,
          batchId: row.id,
          status,
          feeAmountPaise: fee,
          discountPaise,
          discountReason: discountPaise > 0 ? ["Sibling discount", "Early bird offer", "Scholarship"][j % 3] : null,
          enrolledAt,
          completedAt: status === EnrollmentStatus.COMPLETED ? day(batch.end) : null,
          cancelledAt: status === EnrollmentStatus.CANCELLED ? new Date(enrolledAt.getTime() + 5 * DAY) : null,
          cancelReason:
            status === EnrollmentStatus.CANCELLED
              ? batch.status === B.CANCELLED
                ? "Batch was cancelled by the institute"
                : cancelReasons[j % cancelReasons.length]
              : null,
        },
      });
      enrollmentsAdded++;
    }
  }

  // Same simple password for every student and every teacher (admin is not touched).
  const resetStudents = await prisma.user.updateMany({
    where: { role: UserRole.STUDENT, deletedAt: null },
    data: { passwordHash: studentHash, mustChangePassword: false },
  });
  const resetTeachers = await prisma.user.updateMany({
    where: { role: UserRole.TEACHER, deletedAt: null },
    data: { passwordHash: teacherHash, mustChangePassword: false },
  });

  const [cat, cen, tea, stu, cou, bat, enr] = await Promise.all([
    prisma.category.count(),
    prisma.center.count(),
    prisma.teacherProfile.count(),
    prisma.studentProfile.count(),
    prisma.course.count(),
    prisma.batch.count(),
    prisma.enrollment.count(),
  ]);
  console.log(`Added ${enrollmentsAdded} new enrollments.`);
  console.log(`Shared passwords set for ${resetStudents.count} students and ${resetTeachers.count} teachers.`);
  console.log(`Totals now: categories ${cat}, centers ${cen}, teachers ${tea}, students ${stu}, courses ${cou}, batches ${bat}, enrollments ${enr}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
