import { PrismaClient } from '@prisma/client';

console.log('creating prisma client');
const prisma = new PrismaClient();
console.log('client = ', prisma);

async function testConnection() {
  try {
    console.log('Testing database connection...');
    
    // Try to connect to the database
    await prisma.$connect();
    console.log('✅ Database connection successful!');
    
    // Try a simple query
    const userCount = await prisma.user.count();
    console.log(`✅ Query successful! User count: ${userCount}`);
    
  } catch (error) {
    console.error('❌ Database connection failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection(); 
