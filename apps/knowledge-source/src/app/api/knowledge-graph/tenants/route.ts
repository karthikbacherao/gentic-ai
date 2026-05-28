import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const [fromCollections, fromJobs, fromDocs] = await Promise.all([
      db.askbKnowledgeCollection.findMany({
        select: { tenantId: true },
        distinct: [`tenantId`],
        take: 200,
      }),
      db.askbIngestJob.findMany({
        select: { tenantId: true },
        distinct: [`tenantId`],
        take: 200,
      }),
      db.askbSourceDocument.findMany({
        select: { tenantId: true },
        distinct: [`tenantId`],
        take: 200,
      }),
    ])

    const tenantIds = Array.from(new Set([
      ...fromCollections.map((row) => row.tenantId),
      ...fromJobs.map((row) => row.tenantId),
      ...fromDocs.map((row) => row.tenantId),
    ])).sort()

    return NextResponse.json({
      success: true,
      tenants: tenantIds,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : `Failed to load tenants`,
      },
      { status: 500 },
    )
  }
}
