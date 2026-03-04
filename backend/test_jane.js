const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const visits = await prisma.visits.findMany({
    include: {
      patient: true,
      prescriptions: {
        include: { items: true }
      },
      pharmacy_invoices: true
    }
  });
  
  for (const v of visits) {
    if (v.patient && v.patient.name === 'Jane Smith') {
      console.log('--- Jane Smith Visit ---');
      console.log('Status:', v.status_enum);
      console.log('Prescriptions:', JSON.stringify(v.prescriptions, null, 2));
      console.log('Invoices:', JSON.stringify(v.pharmacy_invoices, null, 2));
    }
  }
}

check().catch(console.error).finally(() => prisma.$disconnect());
