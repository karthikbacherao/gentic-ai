import Redis from "ioredis";
import { MongoClient } from "mongodb";
import serverLogger from "@repo/lib/loggly/server";
import prisma from '@repo/database';
import settings from 'settings/config';

let redis = null;
let mongoClient;

(async () => {
  try {
		if (settings.configStoreType === "mongodb") {
    	mongoClient = new MongoClient(process.env.MONGODB_URI);
    	await mongoClient.connect();
    	serverLogger.info("MongoDB connected successfully");
		}
		if (settings.configStoreType === "redis") {
			redis = new Redis();
		}
  } catch (error) {
    serverLogger.error("Failed to connect to MongoDB", error);
  }
})();

class ConfigStore {
  constructor(storeType = "prisma") {
    this.storeType = storeType;
  }

  async get(tenantId, userId, key) {
    try {
      switch (this.storeType) {
        case "redis":
          const redisValue = await redis.get(`${tenantId}:${userId}:${key}`);
          serverLogger.info(`Retrieved value from Redis for key: ${key}`);
          return redisValue;
        case "mongodb":
          const mongoValue = await mongoClient
            .db("configStore")
            .collection("configs")
            .findOne({ tenantId, userId, key });
          serverLogger.info(`Retrieved value from MongoDB for key: ${key}`);
          return mongoValue;
        case "prisma":
        default:
          const prismaValue = await prisma.config.findUnique({
            where: {
              tenantId_userId_key: { tenantId, userId, key },
            },
          });
          serverLogger.info(`Retrieved value from Prisma for key: ${key}`);
          return prismaValue?.value;
      }
    } catch (error) {
      serverLogger.error(`Failed to get value for key: ${key}`, error);
      throw error;
    }
  }

  async set(tenantId, userId, key, value) {
		serverLogger.info('config set: ', tenantId, userId, key, value);
    try {
      switch (this.storeType) {
        case "redis":
          await redis.set(`${tenantId}:${userId}:${key}`, value);
          serverLogger.info(`Saved value to Redis for key: ${key}`);
          break;
        case "mongodb":
          await mongoClient
            .db("configStore")
            .collection("configs")
            .updateOne(
              { tenantId, userId, key },
              { $set: { value } },
              { upsert: true }
            );
          serverLogger.info(`Saved value to MongoDB for key: ${key}`);
          break;
        case "prisma":
        default:
          await prisma.config.upsert({
            where: {
              tenantId_userId_key: { tenantId, userId, key },
            },
            update: { value },
            create: { tenantId, userId, key, value },
          });
          serverLogger.info(`Saved value to Prisma for key: ${key}`);
          break;
      }
    } catch (error) {
      serverLogger.error(`Failed to save value for key: ${key}`, error);
      throw error;
    }
  }
}

export default ConfigStore;
