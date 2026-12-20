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
        designStyle: tpl.designStyle,
        primaryColour: tpl.primaryColour,
        description: tpl.description,
        thumbnailUrl: tpl.previewImageUrl ?? null,
        previewImage: tpl.previewImageUrl ?? null,
        assetReferences: (tpl.assetReferences ?? []) as unknown as Prisma.InputJsonValue,
        templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
        sampleData: tpl.sampleData as unknown as Prisma.InputJsonValue,
        tags: tpl.tags,
        accentSwatch: tpl.accentSwatch,
        backgroundSwatch: tpl.backgroundSwatch,
        sortOrder: tpl.sortOrder,
        popularityScore: tpl.popularityScore,
        isFeatured: tpl.isFeatured,
        isPopular: tpl.isPopular,
        isTrending: tpl.isTrending,
        isPremium: Boolean(tpl.isPremium),
        isActive: true,
      },
      update: {
        templateName: tpl.templateName,
        templateCategory: tpl.templateCategory,
        designStyle: tpl.designStyle,
        primaryColour: tpl.primaryColour,
        description: tpl.description,
        assetReferences: (tpl.assetReferences ?? []) as unknown as Prisma.InputJsonValue,
        templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
        sampleData: tpl.sampleData as unknown as Prisma.InputJsonValue,
        tags: tpl.tags,
        accentSwatch: tpl.accentSwatch,
        backgroundSwatch: tpl.backgroundSwatch,
        sortOrder: tpl.sortOrder,
        popularityScore: tpl.popularityScore,
        isFeatured: tpl.isFeatured,
        isPopular: tpl.isPopular,
        isTrending: tpl.isTrending,
        isPremium: Boolean(tpl.isPremium),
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
