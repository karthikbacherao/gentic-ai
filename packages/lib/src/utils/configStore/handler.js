import { NextResponse } from "next/server";
import ConfigStore from "@repo/lib/utils/configStore";
import serverLogger from "@repo/lib/loggly/server";

export default async function handler(req, res) {

  const body = await req.json();
	serverLogger.info('config store handler', req.body);
  const { type, tenantId, userId, key, value, storeType } = body;
  const configStore = new ConfigStore(storeType || "prisma");

	if (req.method === "GET") {
      serverLogger.error("Method not allowed");
			return NextResponse.json({ success: false, message: "Method Not Allowed" }, { status: 405 });
	}

  try {
    if (type === "GET") {
      const config = await configStore.get(tenantId, userId, key);
      serverLogger.info(`Config retrieved successfully for key: ${key}`);
			return NextResponse.json({ success: true, data: config });
    } else if (type === "SET") {
      await configStore.set(tenantId, userId, key, value);
      serverLogger.info(`Config saved successfully for key: ${key}`);
			return NextResponse.json({ success: true, message: "Config saved" });
    } else {
      serverLogger.error("type should be one of GET or SET");
			return NextResponse.json({ success: false, message: "Type should be one of GET or SET" }, { status: 405 });
    }
  } catch (error) {
    serverLogger.error("Error handling request", error);
		return NextResponse.json({ success: false, message: "Internal Server Error" }, { status: 500 });
  }
}
