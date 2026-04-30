import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';

// Add a product
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const db = getDb();
  const id = nanoid();
  db.prepare(`
    INSERT INTO products (id, analysis_id, brand, product_name, facings, stock_level, shelf_position, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, params.id, body.brand, body.product_name, body.facings, body.stock_level, body.shelf_position ?? null, body.confidence ?? null);
  return NextResponse.json({ id });
}

// Update all products (bulk replace)
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { products } = await req.json();
  const db = getDb();

  const deleteAll = db.prepare('DELETE FROM products WHERE analysis_id = ?');
  const insert = db.prepare(`
    INSERT INTO products (id, analysis_id, brand, product_name, facings, stock_level, shelf_position, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.transaction(() => {
    deleteAll.run(params.id);
    for (const p of products) {
      insert.run(p.id || nanoid(), params.id, p.brand, p.product_name, p.facings, p.stock_level, p.shelf_position ?? null, p.confidence ?? null);
    }
    // Recalculate totals
    const total = (products as { facings: number }[]).reduce((sum, p) => sum + (p.facings || 0), 0);
    const empty = (products as { stock_level: string }[]).filter(p => p.stock_level === 'empty').reduce((sum, p) => sum + ((p as { facings: number }).facings || 0), 0);
    db.prepare(`UPDATE analyses SET total_facings = ?, empty_positions = ? WHERE id = ?`).run(total, empty, params.id);
  })();

  return NextResponse.json({ success: true });
}

// Delete a single product
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { productId } = await req.json();
  const db = getDb();
  db.prepare('DELETE FROM products WHERE id = ? AND analysis_id = ?').run(productId, params.id);
  return NextResponse.json({ success: true });
}
