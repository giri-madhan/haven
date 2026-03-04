import { PrismaClient } from '@prisma/client';
// @ts-ignore
declare const process: any;

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding inventory data...');

    const medicines = [
        { brand_name: 'Crocin', generic_name: 'Paracetamol', current_stock: 1500 },
        { brand_name: 'Amoxil', generic_name: 'Amoxicillin', current_stock: 450 },
        { brand_name: 'Advil', generic_name: 'Ibuprofen', current_stock: 800 },
        { brand_name: 'Zyrtec', generic_name: 'Cetirizine', current_stock: 1200 },
        { brand_name: 'Zithromax', generic_name: 'Azithromycin', current_stock: 300 },
        { brand_name: 'Glucophage', generic_name: 'Metformin', current_stock: 2000 },
        { brand_name: 'Prilosec', generic_name: 'Omeprazole', current_stock: 600 },
        { brand_name: 'EcoSprin', generic_name: 'Aspirin', current_stock: 1000 },
        { brand_name: 'Calcirol', generic_name: 'Cholecalciferol', current_stock: 250 },
        { brand_name: 'Benadryl', generic_name: 'Diphenhydramine', current_stock: 100 },
    ];

    for (const med of medicines) {
        await prisma.inventory.create({
            data: med
        });
    }

    console.log('Seeding completed.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
