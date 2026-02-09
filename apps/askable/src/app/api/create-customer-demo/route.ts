import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url) {
      return NextResponse.json(
        { success: false, message: 'URL is required' },
        { status: 400 }
      );
    }

    // Proxy the request to the external API
    const apiUrl = 'https://www.gentic.in/api/create-demo-agent';
    console.log('Making request to:', apiUrl, 'with body:', { url });
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ url }),
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    // Handle 405 Method Not Allowed
    if (response.status === 405) {
      console.error('Method not allowed (405) - endpoint may not support POST or requires different method');
      return NextResponse.json(
        { success: false, message: 'The API endpoint does not support this request method. Please contact support.' },
        { status: 405 }
      );
    }

    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    const responseText =
      typeof response.text === 'function'
        ? await response.text()
        : typeof response.json === 'function'
          ? JSON.stringify(await response.json())
          : '';
    
    if (!contentType || !contentType.includes('application/json')) {
      console.error('Non-JSON response from API. Status:', response.status);
      console.error('Response preview:', responseText.substring(0, 1000));
      
      // If it's a 404 or the endpoint doesn't exist, provide a helpful message
      if (response.status === 404 || responseText.includes('__next_error__')) {
        return NextResponse.json(
          { success: false, message: 'The demo creation service is currently unavailable. Please try again later.' },
          { status: 503 }
        );
      }
      
      return NextResponse.json(
        { success: false, message: 'Invalid response from server. Please try again later.' },
        { status: 500 }
      );
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse JSON response:', parseError);
      return NextResponse.json(
        { success: false, message: 'Invalid response format from server.' },
        { status: 500 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: data.message || 'Failed to create demo' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error creating customer demo:', error);
    
    // Handle JSON parsing errors specifically
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: 'Invalid response from server. Please try again later.' },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: 'An error occurred while creating the demo' },
      { status: 500 }
    );
  }
}

