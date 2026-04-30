import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(params.id);
  if (!analysis) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const products = db.prepare('SELECT * FROM products WHERE analysis_id = ? ORDER BY facings DESC').all(params.id);
  return NextResponse.json({ analysis, products });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  db.prepare('DELETE FROM analyses WHERE id = ?').run(params.id);
  return NextResponse.json({ success: true });
}
