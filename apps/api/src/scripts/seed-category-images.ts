import { prisma } from "../lib/prisma";

async function main() {
  const rows = await prisma.category.findMany({ where: { imageUrl: null }, select: { id: true, slug: true } });
  for (const row of rows) {
    await prisma.category.update({
      where: { id: row.id },
      data: { imageUrl: `https://picsum.photos/seed/category-${row.slug}/800/450` },
    });
  }
  console.log(`Placeholder images added to ${rows.length} categories.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
