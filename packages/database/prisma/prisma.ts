import { PrismaClient } from '../generated/client'
//import { withAccelerate } from '@prisma/extension-accelerate'

//import { PrismaNeon } from '@prisma/adapter-neon'
//import { Pool } from '@neondatabase/serverless'
//const neon = new Pool({ connectionString: process.env.DIRECT_URL })
//const adapter = new PrismaNeon(neon)

let prisma: PrismaClient;

if (process.env.NODE_ENV === "production") {
  //prisma = new PrismaClient().$extends(withAccelerate());
  prisma = new PrismaClient()
} else {
  let globalWithPrisma = global as typeof globalThis & {
    prisma: PrismaClient;
  };
  if (!globalWithPrisma.prisma) {
    //globalWithPrisma.prisma = new PrismaClient().$extends(withAccelerate());
    //globalWithPrisma.prisma = new PrismaClient({adapter});
   	globalWithPrisma.prisma = new PrismaClient();
  }
  prisma = globalWithPrisma.prisma;
}

export default prisma;
