import { NextRequest, NextResponse } from 'next/server';
import { discoverAndStoreUrls } from '@/lib/services/firecrawl';
import { db } from '@/lib/db';
import { tasks } from '@trigger.dev/sdk/v3';

export async function POST(request: NextRequest) {
  try {
    const { websiteId, tenantId, url } = await request.json();

    if (!websiteId || !tenantId || !url) {
      return NextResponse.json(
        { error: 'Missing required fields: websiteId, tenantId, url' },
        { status: 400 }
      );
    }

    console.log(`Starting indexing for website: ${url} ${tenantId}`);

    // Step 1: Use Firecrawl to discover all URLs
    // Get website to retrieve userId for attribution
    const website = await db.askbWebsite.findUnique({
      where: { id: websiteId, tenantId },
      select: { userId: true },
    });

    const discoveredUrls = await discoverAndStoreUrls({
      url,
      websiteId,
      tenantId,
      userId: website?.userId || tenantId,
    });

    if (!discoveredUrls || discoveredUrls.length === 0) {
      console.warn('No URLs discovered. Ending job.');
      return NextResponse.json({
        success: true,
        message: 'No URLs discovered',
        discoveredUrls: [],
        count: 0,
      });
    }

    // Step 2: Fan out and trigger a job for each URL
    console.log(`Discovered ${discoveredUrls.length} URLs. Triggering individual processing jobs.`);
    
    const runs = await Promise.all(
      discoveredUrls.map((urlRecord) =>
        tasks.trigger('process-single-url', {
          urlId: urlRecord.id,
          url: urlRecord.url,
          tenantId,
        })
      )
    );

    console.log(`Successfully triggered ${runs.length} URL processing jobs.`);

    return NextResponse.json({
      success: true,
      message: `Successfully triggered ${runs.length} URL processing jobs`,
      discoveredUrls,
      count: discoveredUrls.length,
      triggeredJobs: runs.length,
    });
  } catch (error) {
    console.error('Error in index-website API:', error);
    return NextResponse.json(
      { 
        error: 'Failed to index website', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
