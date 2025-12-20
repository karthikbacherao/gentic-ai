import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium'; // Standard version

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
		 if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

		const isLocal = process.env.NODE_ENV === "development";

		// --- DOMAIN EXTRACTION LOGIC ---
    let domainName = "screenshot";
    try {
      const parsedUrl = new URL(url);
      // Extracts "example.com" from "https://example.com/path"
      // Then replaces dots with dashes for cleaner filenames
      domainName = parsedUrl.hostname.replace(/\./g, "-");
    } catch (e) {
      console.error("Invalid URL provided for domain extraction");
    }

    // 1. Launch Browser
    const browser = await puppeteer.launch({
			args: isLocal ? [] : chromium.args,
			//@ts-ignore
      defaultViewport: chromium.defaultViewport,
			executablePath: isLocal
        ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        : await chromium.executablePath(),
			//@ts-ignore
      headless: chromium.headless,
    });

		const page = await browser.newPage();
    // 1. Set for High Resolution (Retina-like)
    await page.setViewport({
      width: 1920,               // Standard Desktop Width
      height: 1080,              // Standard Desktop Height
      deviceScaleFactor: 2,      // 2x resolution for crispness
      isMobile: false,
      hasTouch: false,
    });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

    const buffer = await page.screenshot({ type: "png" });
    await browser.close();

    // 2. Call the Upload Blob API directly (Internal chaining)
    const genticUrl = process.env.NEXT_PUBLIC_GENTIC_URL || `https://www.gentic.in`;
   	const filename = `askable/web-screenshot/${domainName}-${Date.now()}.png`; 

    const uploadResponse = await fetch(`${genticUrl}/api/upload-blob?filename=${encodeURIComponent(filename)}`, {
      method: 'POST',
			//@ts-ignore
      body: buffer, // Send the raw buffer
      headers: { 'Content-Type': 'image/png' }
    });

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload to Vercel Blob');
    }

    const blobData = await uploadResponse.json();

    // 3. Return the stored URL to the original caller
		return NextResponse.json({
      url: blobData.url,
      filename: filename // Returning this helps if you want to track it later
    });

  } catch (error: any) {
    console.error("Chain Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
