import { prisma } from "../lib/prisma";

async function main() {
  const rows = await prisma.$queryRaw<{ now: Date }[]>`SELECT now() AS now`;
  console.log("Database connection OK. Server time:", rows[0]?.now);
}

main()
  .catch((error) => {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
