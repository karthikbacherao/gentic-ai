// scripts/updateCustomers.js

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateCustomers() {
  // Fetch all customers
  const customers = await prisma.customers.findMany();

  for (const customer of customers) {
    // Logic to determine the userId for the existing customer
    // For example, if you have some mapping or logic to associate a customer with a user
    const userId = await determineUserId(customer);

    // Update the customer with the userId
    await prisma.customers.update({
      where: { id: customer.id },
      data: { userId },
    });
  }

  console.log('Customers updated successfully');
}

async function determineUserId(customer) {
  // Implement your logic to determine the userId based on the existing customer data
  // For example, if you have a mapping of customer email to user id
  const user = await prisma.user.findFirst({
    where: { email: customer.email },
  });
  return user ? user.id : null;
}

updateCustomers()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

