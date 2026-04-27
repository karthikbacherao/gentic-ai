import { NextResponse } from 'next/server';
import { askableProductProfile } from '@/cms/askable-product-profile';

export async function GET() {
  return NextResponse.json(
    {
      product: askableProductProfile,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=900',
      },
    }
  );
}

