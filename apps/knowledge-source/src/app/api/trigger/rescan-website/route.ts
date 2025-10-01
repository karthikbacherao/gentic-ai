import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { discoverNewUrls } from '@/lib/services/firecrawl';
import { tasks } from '@trigger.dev/sdk/v3';

export async function POST(request: NextRequest) {
  try {
    console.log('Starting weekly rescan of all websites');

    // Step 1: Fetch all websites
    const websites = await db.askbWebsite.findMany({
      select: {
        id: true,
        url: true,
        tenantId: true
      }
    });

    if (websites.length === 0) {
      console.log('No websites found for rescan');
      return NextResponse.json({
        success: true,
        message: 'No websites found for rescan',
        websitesProcessed: 0,
        totalNewUrls: 0,
        totalJobsTriggered: 0,
      });
    }

    console.log(`Found ${websites.length} websites to rescan`);

    let totalNewUrls = 0;
    let totalJobsTriggered = 0;
    const results = [];

    // Step 2: Process each website
    for (const website of websites) {
      try {
        console.log(`Rescanning website: ${website.url}`);

        // Discover new URLs for this website
        const newUrls = await discoverNewUrls({
          websiteId: website.id,
          tenantId: website.tenantId
        });

        if (newUrls.length > 0) {
          console.log(`Found ${newUrls.length} new URLs for website ${website.url}`);

          // Trigger processing jobs for new URLs
          const runs = await Promise.all(
            newUrls.map((urlRecord) =>
              tasks.trigger('process-single-url', {
                urlId: urlRecord.id,
                url: urlRecord.url,
                tenantId: website.tenantId,
              })
            )
          );

          console.log(`Triggered ${runs.length} processing jobs for new URLs from ${website.url}`);
          
          totalNewUrls += newUrls.length;
          totalJobsTriggered += runs.length;
          
          results.push({
            websiteId: website.id,
            websiteUrl: website.url,
            newUrlsFound: newUrls.length,
            jobsTriggered: runs.length,
            success: true,
          });
        } else {
          console.log(`No new URLs found for website ${website.url}`);
          results.push({
            websiteId: website.id,
            websiteUrl: website.url,
            newUrlsFound: 0,
            jobsTriggered: 0,
            success: true,
          });
        }
      } catch (error) {
        console.error(`Error rescanning website ${website.url}:`, error);
        results.push({
          websiteId: website.id,
          websiteUrl: website.url,
          error: error instanceof Error ? error.message : 'Unknown error',
          success: false,
        });
        // Continue with other websites even if one fails
      }
    }

    console.log('Weekly rescan completed');

    return NextResponse.json({
      success: true,
      message: 'Weekly rescan completed',
      websitesProcessed: websites.length,
      totalNewUrls,
      totalJobsTriggered,
      results,
    });
  } catch (error) {
    console.error('Error in weekly rescan:', error);
    return NextResponse.json(
      { 
        error: 'Failed to rescan websites', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
