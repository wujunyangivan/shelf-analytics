import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') || 'json';
  const analysisId = searchParams.get('analysisId');

  const db = getDb();

  let query = `
    SELECT
      a.id as analysis_id,
      a.original_name,
      a.store_name,
      a.store_location,
      a.notes,
      a.shelf_summary,
      a.total_facings,
      a.estimated_capacity,
      a.empty_positions,
      a.created_at,
      a.analyzed_at,
      p.brand,
      p.product_name,
      p.facings,
      p.stock_level,
      p.shelf_position,
      p.confidence
    FROM analyses a
    JOIN products p ON p.analysis_id = a.id
    WHERE a.status = 'complete'
  `;
  const params: string[] = [];
  if (analysisId) {
    query += ' AND a.id = ?';
    params.push(analysisId);
  }
  query += ' ORDER BY a.created_at DESC, p.facings DESC';

  const rows = db.prepare(query).all(...params) as Record<string, unknown>[];

  if (format === 'csv') {
    if (rows.length === 0) {
      return new NextResponse('No data', { headers: { 'Content-Type': 'text/csv' } });
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map(row => headers.map(h => {
        const val = row[h];
        if (val === null || val === undefined) return '';
        const str = String(val);
        return str.includes(',') || str.includes('"') || str.includes('\n')
          ? `"${str.replace(/"/g, '""')}"` : str;
      }).join(','))
    ].join('\n');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="shelflens-export-${Date.now()}.csv"`,
      },
    });
  }

  return NextResponse.json(rows, {
    headers: {
      'Content-Disposition': `attachment; filename="shelflens-export-${Date.now()}.json"`,
    },
  });
}
