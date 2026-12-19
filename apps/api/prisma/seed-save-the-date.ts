import { Prisma, PrismaClient } from '@prisma/client';
import { SAVE_THE_DATE_TEMPLATES } from '@utsavly/shared';

const prisma = new PrismaClient();

async function main() {
  for (const tpl of SAVE_THE_DATE_TEMPLATES) {
    await prisma.saveTheDateTemplate.upsert({
      where: { slug: tpl.slug },
      create: {
        slug: tpl.slug,
        templateName: tpl.templateName,
        templateCategory: tpl.templateCategory,
        description: tpl.description,
        thumbnailUrl: null,
        templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
        sortOrder: tpl.sortOrder,
        isActive: true,
      },
      update: {
        templateName: tpl.templateName,
        templateCategory: tpl.templateCategory,
        description: tpl.description,
        templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
        sortOrder: tpl.sortOrder,
        isActive: true,
      },
    });
  }
  console.log(`Seeded ${SAVE_THE_DATE_TEMPLATES.length} Save the Date templates.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
