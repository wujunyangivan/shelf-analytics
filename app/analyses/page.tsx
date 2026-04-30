import Link from 'next/link';
import { getDb } from '@/lib/db';
import { formatDate } from '@/lib/utils';
import { Upload, Eye, Package } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function AnalysesPage() {
  const db = getDb();
  const analyses = db.prepare(`
    SELECT a.*, COUNT(p.id) as product_count, COUNT(DISTINCT p.brand) as brand_count
    FROM analyses a
    LEFT JOIN products p ON p.analysis_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `).all() as Array<{
    id: string; original_name: string; status: string; store_name: string | null;
    store_location: string | null; created_at: string; product_count: number;
    brand_count: number; total_facings: number | null; filename: string; file_type: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analyses</h1>
          <p className="text-gray-500 mt-1">{analyses.length} shelf {analyses.length === 1 ? 'analysis' : 'analyses'}</p>
        </div>
        <Link href="/upload" className="flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-lg hover:bg-sky-700 transition-colors font-medium text-sm">
          <Upload className="w-4 h-4" />
          New Upload
        </Link>
      </div>

      {analyses.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
          <Package className="w-12 h-12 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">No analyses yet</p>
          <Link href="/upload" className="text-sky-600 hover:underline text-sm mt-2 block">Upload your first shelf image</Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {analyses.map((a) => (
            <div key={a.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                {a.file_type.startsWith('image/') ? (
                  <img src={`/uploads/${a.filename}`} alt={a.original_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">Video</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{a.original_name}</p>
                <p className="text-sm text-gray-500 mt-0.5">
                  {[a.store_name, a.store_location].filter(Boolean).join(' · ') || 'Unknown store'}
                  {' · '}
                  {formatDate(a.created_at)}
                </p>
                {a.status === 'complete' && (
                  <div className="flex gap-4 mt-1.5 text-xs text-gray-400">
                    <span>{a.brand_count} brands</span>
                    <span>{a.product_count} products</span>
                    {a.total_facings != null && <span>{a.total_facings} total facings</span>}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  a.status === 'complete' ? 'bg-green-100 text-green-700' :
                  a.status === 'analyzing' ? 'bg-sky-100 text-sky-700' :
                  a.status === 'error' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {a.status}
                </span>
                <Link href={`/analyses/${a.id}`} className="flex items-center gap-1.5 text-sm text-sky-600 hover:text-sky-700 font-medium">
                  <Eye className="w-4 h-4" />
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
