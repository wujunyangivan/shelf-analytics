import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { analyzeShelfImage } from '@/lib/anthropic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const id = nanoid();
    const ext = path.extname(file.name).toLowerCase() || '.jpg';
    const filename = `${id}${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    await writeFile(path.join(uploadDir, filename), Buffer.from(bytes));

    const db = getDb();
    db.prepare(`
      INSERT INTO analyses (id, filename, original_name, file_type, status, store_name, store_location, notes)
      VALUES (?, ?, ?, ?, 'analyzing', ?, ?, ?)
    `).run(
      id,
      filename,
      file.name,
      file.type,
      formData.get('storeName') || null,
      formData.get('storeLocation') || null,
      formData.get('notes') || null
    );

    // Run analysis (async but we await it here for simplicity)
    try {
      const isVideo = file.type.startsWith('video/');
      if (!isVideo) {
        const result = await analyzeShelfImage(`uploads/${filename}`);

        const productInsert = db.prepare(`
          INSERT INTO products (id, analysis_id, brand, product_name, facings, stock_level, shelf_position, confidence)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const insertMany = db.transaction((products: typeof result.products) => {
          for (const p of products) {
            productInsert.run(nanoid(), id, p.brand, p.product_name, p.facings, p.stock_level, p.shelf_position, p.confidence);
          }
        });

        insertMany(result.products);

        db.prepare(`
          UPDATE analyses SET
            status = 'complete',
            shelf_summary = ?,
            total_facings = ?,
            estimated_capacity = ?,
            empty_positions = ?,
            analyzed_at = datetime('now')
          WHERE id = ?
        `).run(result.shelf_summary, result.total_facings, result.estimated_capacity, result.empty_positions, id);
      } else {
        db.prepare(`
          UPDATE analyses SET status = 'error', error_message = 'Video frame extraction not yet supported. Please upload individual frames as images.'
          WHERE id = ?
        `).run(id);
      }
    } catch (analysisError) {
      db.prepare(`
        UPDATE analyses SET status = 'error', error_message = ?
        WHERE id = ?
      `).run(analysisError instanceof Error ? analysisError.message : 'Analysis failed', id);
    }

    return NextResponse.json({ id });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
