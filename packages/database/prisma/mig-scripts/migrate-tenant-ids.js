const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function migrateTenantIds() {
  try {
    console.log('Starting tenant ID migration...');

    // Get all users who have the old 'askable-global' tenantId
    const oldTenantUsers = await prisma.askbUserRole.findMany({
      where: {
        tenantId: 'askable-global',
        isActive: true,
      },
    });

    console.log(`Found ${oldTenantUsers.length} users with old tenant ID`);

    for (const userRole of oldTenantUsers) {
      // Get the user to create a unique tenantId
      const user = await prisma.user.findUnique({
        where: { email: userRole.email },
      });

      if (user) {
        const newTenantId = `askable-${user.id}`;
        
        // Update the user role with the new tenantId
        await prisma.askbUserRole.update({
          where: { id: userRole.id },
          data: { tenantId: newTenantId },
        });

        console.log(`Updated user ${user.email} to tenantId: ${newTenantId}`);
      } else {
        console.log(`User not found for email: ${userRole.email}`);
      }
    }

    console.log('Tenant ID migration completed successfully!');
  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    await prisma.$disconnect();
  }
}

migrateTenantIds();
