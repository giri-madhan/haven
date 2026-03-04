const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const visits = await prisma.visits.findMany();
  console.log("Total visits:", visits.length);
  const archived = visits.filter(v => v.status_enum === 'ARCHIVED');
  console.log("Archived visits:", archived.length);
  console.log("All statuses:", visits.map(v => v.status_enum));
}

check().catch(console.error).finally(() => prisma.$disconnect());
