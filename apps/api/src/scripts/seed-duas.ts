import { prisma } from "../lib/prisma";
import { DuaCategoryKind } from "../generated/prisma/client";

// Starter content. Every dua here is saved as "not reviewed": a teacher should check the
// Arabic text and the translations against a trusted source before the app is released.

interface DuaSeed {
  title: string;
  titleUrdu: string;
  arabic: string;
  transliteration: string;
  urdu: string;
  english: string;
  reference: string;
  count?: number;
}

interface CategorySeed {
  name: string;
  nameUrdu: string;
  icon: string;
  kind: DuaCategoryKind;
  duas: DuaSeed[];
}

const TIRMIDHI = "Jami at-Tirmidhi";
const MUSLIM = "Sahih Muslim";
const BUKHARI = "Sahih al-Bukhari";
const ABU_DAWUD = "Sunan Abi Dawud";

const categories: CategorySeed[] = [
  {
    name: "Morning Adhkar",
    nameUrdu: "صبح کے اذکار",
    icon: "sunny-outline",
    kind: DuaCategoryKind.MORNING,
    duas: [
      {
        title: "Morning supplication",
        titleUrdu: "صبح کی دعا",
        arabic: "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ",
        transliteration: "Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu, wa ilaykan-nushur.",
        urdu: "اے اللہ! ہم نے تیرے ہی نام کے ساتھ صبح کی اور تیرے ہی نام کے ساتھ شام کی، تیرے ہی نام کے ساتھ ہم زندہ رہتے ہیں اور تیرے ہی نام کے ساتھ مرتے ہیں، اور تیری ہی طرف اٹھ کر جانا ہے۔",
        english: "O Allah, by You we enter the morning and by You we enter the evening; by You we live and by You we die, and to You is the resurrection.",
        reference: `${TIRMIDHI}; ${ABU_DAWUD}`,
      },
      {
        title: "Glorifying Allah, 100 times",
        titleUrdu: "سبحان اللہ و بحمدہ (سو مرتبہ)",
        arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration: "Subhan Allahi wa bihamdihi.",
        urdu: "اللہ پاک ہے اور ہم اس کی تعریف کرتے ہیں۔",
        english: "Glory be to Allah and praise be to Him.",
        reference: MUSLIM,
        count: 100,
      },
    ],
  },
  {
    name: "Evening Adhkar",
    nameUrdu: "شام کے اذکار",
    icon: "moon-outline",
    kind: DuaCategoryKind.EVENING,
    duas: [
      {
        title: "Evening supplication",
        titleUrdu: "شام کی دعا",
        arabic: "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ",
        transliteration: "Allahumma bika amsayna, wa bika asbahna, wa bika nahya, wa bika namutu, wa ilaykal-masir.",
        urdu: "اے اللہ! ہم نے تیرے ہی نام کے ساتھ شام کی اور تیرے ہی نام کے ساتھ صبح کی، تیرے ہی نام کے ساتھ ہم زندہ رہتے ہیں اور تیرے ہی نام کے ساتھ مرتے ہیں، اور تیری ہی طرف لوٹ کر جانا ہے۔",
        english: "O Allah, by You we enter the evening and by You we enter the morning; by You we live and by You we die, and to You is the final return.",
        reference: `${TIRMIDHI}; ${ABU_DAWUD}`,
      },
      {
        title: "Glorifying Allah, 100 times",
        titleUrdu: "سبحان اللہ و بحمدہ (سو مرتبہ)",
        arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration: "Subhan Allahi wa bihamdihi.",
        urdu: "اللہ پاک ہے اور ہم اس کی تعریف کرتے ہیں۔",
        english: "Glory be to Allah and praise be to Him.",
        reference: MUSLIM,
        count: 100,
      },
    ],
  },
  {
    name: "After Salah",
    nameUrdu: "نماز کے بعد کے اذکار",
    icon: "checkmark-done-outline",
    kind: DuaCategoryKind.AFTER_SALAH,
    duas: [
      {
        title: "Seeking forgiveness",
        titleUrdu: "استغفار",
        arabic: "أَسْتَغْفِرُ اللَّهَ",
        transliteration: "Astaghfirullah.",
        urdu: "میں اللہ سے مغفرت مانگتا ہوں۔",
        english: "I seek forgiveness from Allah.",
        reference: MUSLIM,
        count: 3,
      },
      {
        title: "Subhan Allah",
        titleUrdu: "تسبیح: سبحان اللہ",
        arabic: "سُبْحَانَ اللَّهِ",
        transliteration: "Subhan Allah.",
        urdu: "اللہ پاک ہے۔",
        english: "Glory be to Allah.",
        reference: MUSLIM,
        count: 33,
      },
      {
        title: "Alhamdulillah",
        titleUrdu: "تحمید: الحمد للہ",
        arabic: "الْحَمْدُ لِلَّهِ",
        transliteration: "Alhamdulillah.",
        urdu: "تمام تعریفیں اللہ کے لیے ہیں۔",
        english: "All praise is for Allah.",
        reference: MUSLIM,
        count: 33,
      },
      {
        title: "Allahu Akbar",
        titleUrdu: "تکبیر: اللہ اکبر",
        arabic: "اللَّهُ أَكْبَرُ",
        transliteration: "Allahu Akbar.",
        urdu: "اللہ سب سے بڑا ہے۔",
        english: "Allah is the Greatest.",
        reference: MUSLIM,
        count: 33,
      },
    ],
  },
  {
    name: "Eating and Drinking",
    nameUrdu: "کھانے پینے کی دعائیں",
    icon: "restaurant-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Before eating",
        titleUrdu: "کھانے سے پہلے کی دعا",
        arabic: "بِسْمِ اللَّهِ",
        transliteration: "Bismillah.",
        urdu: "اللہ کے نام سے (شروع کرتا ہوں)۔",
        english: "In the name of Allah.",
        reference: `${ABU_DAWUD}; ${TIRMIDHI}`,
      },
      {
        title: "If you forget to say it at the start",
        titleUrdu: "اگر شروع میں بسم اللہ بھول جائے",
        arabic: "بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ",
        transliteration: "Bismillahi awwalahu wa akhirahu.",
        urdu: "اللہ کے نام سے، اس کے شروع میں بھی اور اس کے آخر میں بھی۔",
        english: "In the name of Allah, at its beginning and at its end.",
        reference: `${ABU_DAWUD}; ${TIRMIDHI}`,
      },
      {
        title: "After eating",
        titleUrdu: "کھانے کے بعد کی دعا",
        arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ",
        transliteration: "Alhamdu lillahil-ladhi at'amana wa saqana wa ja'alana muslimin.",
        urdu: "تمام تعریفیں اس اللہ کے لیے ہیں جس نے ہمیں کھلایا، پلایا اور ہمیں مسلمان بنایا۔",
        english: "All praise is for Allah who fed us, gave us drink, and made us Muslims.",
        reference: `${ABU_DAWUD}; ${TIRMIDHI}`,
      },
    ],
  },
  {
    name: "Sleeping and Waking",
    nameUrdu: "سونے اور جاگنے کی دعائیں",
    icon: "bed-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Before sleeping",
        titleUrdu: "سونے سے پہلے کی دعا",
        arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
        transliteration: "Bismika Allahumma amutu wa ahya.",
        urdu: "اے اللہ! تیرے ہی نام کے ساتھ میں مرتا ہوں (سوتا ہوں) اور زندہ ہوتا ہوں (جاگتا ہوں)۔",
        english: "In Your name, O Allah, I die and I live.",
        reference: BUKHARI,
      },
      {
        title: "On waking up",
        titleUrdu: "جاگنے کے بعد کی دعا",
        arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
        transliteration: "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
        urdu: "تمام تعریفیں اس اللہ کے لیے ہیں جس نے ہمیں سلانے کے بعد جگایا، اور اسی کی طرف اٹھ کر جانا ہے۔",
        english: "All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.",
        reference: BUKHARI,
      },
    ],
  },
  {
    name: "Masjid",
    nameUrdu: "مسجد کی دعائیں",
    icon: "business-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Entering the masjid",
        titleUrdu: "مسجد میں داخل ہونے کی دعا",
        arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
        transliteration: "Allahumma iftah li abwaba rahmatik.",
        urdu: "اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔",
        english: "O Allah, open for me the doors of Your mercy.",
        reference: MUSLIM,
      },
      {
        title: "Leaving the masjid",
        titleUrdu: "مسجد سے نکلنے کی دعا",
        arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
        transliteration: "Allahumma inni as'aluka min fadlik.",
        urdu: "اے اللہ! میں تجھ سے تیرے فضل کا سوال کرتا ہوں۔",
        english: "O Allah, I ask You for Your bounty.",
        reference: MUSLIM,
      },
    ],
  },
  {
    name: "Daily Life",
    nameUrdu: "روزمرہ کی دعائیں",
    icon: "home-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Before entering the bathroom",
        titleUrdu: "بیت الخلا میں داخل ہونے سے پہلے کی دعا",
        arabic: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ",
        transliteration: "Allahumma inni a'udhu bika minal-khubuthi wal-khaba'ith.",
        urdu: "اے اللہ! میں ناپاک جنوں، نر اور مادہ، سے تیری پناہ مانگتا ہوں۔",
        english: "O Allah, I seek refuge in You from the male and female evil ones.",
        reference: `${BUKHARI}; ${MUSLIM}`,
      },
      {
        title: "After leaving the bathroom",
        titleUrdu: "بیت الخلا سے نکلنے کی دعا",
        arabic: "غُفْرَانَكَ",
        transliteration: "Ghufranak.",
        urdu: "(اے اللہ!) میں تیری مغفرت چاہتا ہوں۔",
        english: "I ask for Your forgiveness.",
        reference: `${ABU_DAWUD}; ${TIRMIDHI}`,
      },
      {
        title: "Leaving the house",
        titleUrdu: "گھر سے نکلنے کی دعا",
        arabic: "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
        transliteration: "Bismillahi tawakkaltu 'alallahi wa la hawla wa la quwwata illa billah.",
        urdu: "اللہ کے نام سے، میں نے اللہ پر بھروسا کیا، اور نہ گناہ سے بچنے کی طاقت ہے نہ نیکی کرنے کی قوت، مگر اللہ ہی کی توفیق سے۔",
        english: "In the name of Allah, I place my trust in Allah; there is no power and no strength except with Allah.",
        reference: `${ABU_DAWUD}; ${TIRMIDHI}`,
      },
    ],
  },
  {
    name: "Seeking Knowledge",
    nameUrdu: "علم کی دعائیں",
    icon: "school-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Increase in knowledge",
        titleUrdu: "علم میں اضافے کی دعا",
        arabic: "رَبِّ زِدْنِي عِلْمًا",
        transliteration: "Rabbi zidni 'ilma.",
        urdu: "اے میرے رب! میرے علم میں اضافہ فرما۔",
        english: "My Lord, increase me in knowledge.",
        reference: "Surah Ta-Ha 20:114",
      },
      {
        title: "Ease in learning",
        titleUrdu: "سینہ کھولنے اور کام آسان ہونے کی دعا",
        arabic: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي",
        transliteration: "Rabbi-shrah li sadri wa yassir li amri.",
        urdu: "اے میرے رب! میرا سینہ کھول دے اور میرا کام آسان کر دے۔",
        english: "My Lord, expand for me my chest and ease my task for me.",
        reference: "Surah Ta-Ha 20:25-26",
      },
    ],
  },
  {
    name: "Quranic Duas",
    nameUrdu: "قرآنی دعائیں",
    icon: "book-outline",
    kind: DuaCategoryKind.GENERAL,
    duas: [
      {
        title: "Good in this world and the next",
        titleUrdu: "دنیا اور آخرت کی بھلائی کی دعا",
        arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
        transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
        urdu: "اے ہمارے رب! ہمیں دنیا میں بھلائی دے اور آخرت میں بھی بھلائی دے اور ہمیں آگ کے عذاب سے بچا لے۔",
        english: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
        reference: "Surah Al-Baqarah 2:201",
      },
      {
        title: "The supplication of Yunus",
        titleUrdu: "حضرت یونس علیہ السلام کی دعا",
        arabic: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
        transliteration: "La ilaha illa anta subhanaka inni kuntu minaz-zalimin.",
        urdu: "تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی ظلم کرنے والوں میں سے تھا۔",
        english: "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.",
        reference: "Surah Al-Anbiya 21:87",
      },
    ],
  },
];

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to add starter duas in production");

  let addedCategories = 0;
  let addedDuas = 0;

  for (const [categoryIndex, category] of categories.entries()) {
    const slug = slugify(category.name);
    let row = await prisma.duaCategory.findFirst({
      where: { OR: [{ slug }, { name: category.name }] },
      select: { id: true },
    });
    if (!row) {
      row = await prisma.duaCategory.create({
        data: {
          name: category.name,
          nameUrdu: category.nameUrdu,
          slug,
          icon: category.icon,
          kind: category.kind,
          sortOrder: categoryIndex + 1,
        },
        select: { id: true },
      });
      addedCategories++;
    }

    for (const [duaIndex, dua] of category.duas.entries()) {
      const existing = await prisma.dua.findFirst({
        where: { categoryId: row.id, title: dua.title },
        select: { id: true },
      });
      if (existing) continue;

      await prisma.dua.create({
        data: {
          categoryId: row.id,
          title: dua.title,
          titleUrdu: dua.titleUrdu,
          arabic: dua.arabic,
          transliteration: dua.transliteration,
          translationUrdu: dua.urdu,
          translationEnglish: dua.english,
          reference: dua.reference,
          repeatCount: dua.count ?? 1,
          sortOrder: duaIndex + 1,
          isPublished: true,
          reviewedAt: null,
        },
      });
      addedDuas++;
    }
  }

  const [categoryTotal, duaTotal] = await Promise.all([prisma.duaCategory.count(), prisma.dua.count()]);
  console.log(`Added ${addedCategories} categories and ${addedDuas} duas.`);
  console.log(`Totals now: ${categoryTotal} categories, ${duaTotal} duas. All are marked "not reviewed".`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());