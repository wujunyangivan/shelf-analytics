import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const analyses = db.prepare(`
    SELECT a.*, COUNT(p.id) as product_count, COUNT(DISTINCT p.brand) as brand_count
    FROM analyses a
    LEFT JOIN products p ON p.analysis_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `).all();
  return NextResponse.json(analyses);
}
