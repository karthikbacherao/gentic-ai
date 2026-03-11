// Prisma seed script for TEST* models
// If not installed: npm install @prisma/client faker-js/faker
import { PrismaClient } from '../../generated/client';
// @ts-ignore
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

const TENANT_ID = 'testTenant';
const USER_ID = 'testUser';

async function main() {
  // Seed TESTCustomer
  const customers = [];
  for (let i = 0; i < 100; i++) {
    customers.push(
      await prisma.tESTCustomer.create({
        data: {
          tenantId: TENANT_ID,
          userId: USER_ID,
          email: faker.internet.email(),
          name: faker.person.fullName(),
        },
      })
    );
  }

  // Seed TESTProduct
  const products = [];
  for (let i = 0; i < 50; i++) {
    products.push(
      await prisma.tESTProduct.create({
        data: {
          tenantId: TENANT_ID,
          userId: USER_ID,
          name: faker.commerce.productName(),
          description: faker.commerce.productDescription(),
          price: parseFloat(faker.commerce.price()),
          sku: faker.string.uuid(),
        },
      })
    );
  }

  // Seed TESTTransaction
  for (let i = 0; i < 200; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const product = products[Math.floor(Math.random() * products.length)];
    const quantity = faker.number.int({ min: 1, max: 5 });
    await prisma.tESTTransaction.create({
      data: {
        tenantId: TENANT_ID,
        userId: USER_ID,
        customerId: customer.id,
        productId: product.id,
        quantity,
        totalAmount: product.price * quantity,
        transactionDate: faker.date.recent({ days: 30 }),
      },
    });
  }

  // Seed TESTCustomerReview
  for (let i = 0; i < 100; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const product = products[Math.floor(Math.random() * products.length)];
    await prisma.tESTCustomerReview.create({
      data: {
        tenantId: TENANT_ID,
        userId: USER_ID,
        customerId: customer.id,
        productId: product.id,
        rating: faker.number.int({ min: 1, max: 5 }),
        comment: faker.lorem.sentence(),
      },
    });
  }
}

main()
  .then(() => {
    console.log('Seed complete');
    return prisma.$disconnect();
  })
  .catch((e) => {
    console.error(e);
    return prisma.$disconnect();
  });

