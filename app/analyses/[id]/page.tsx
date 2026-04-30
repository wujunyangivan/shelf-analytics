import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { formatDate, STOCK_LEVEL_COLORS, STOCK_LEVEL_LABELS, CHART_COLORS } from '@/lib/utils';
import BrandChart from '@/components/BrandChart';
import StockLevelBar from '@/components/StockLevelBar';
import { ArrowLeft, Download, AlertCircle, CheckCircle, Clock, TrendingUp, Pencil } from 'lucide-react';
import type { Analysis, Product } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function AnalysisDetail({ params }: { params: { id: string } }) {
  const db = getDb();
  const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(params.id) as Analysis | undefined;
  if (!analysis) notFound();
  const products = db.prepare('SELECT * FROM products WHERE analysis_id = ? ORDER BY facings DESC').all(params.id) as Product[];

  // Compute brand aggregations
  const brandMap = new Map<string, { facings: number; products: number }>();
  for (const p of products) {
    const existing = brandMap.get(p.brand) || { facings: 0, products: 0 };
    brandMap.set(p.brand, { facings: existing.facings + p.facings, products: existing.products + 1 });
  }
  const totalFacings = Array.from(brandMap.values()).reduce((sum, b) => sum + b.facings, 0);
  const brandData = Array.from(brandMap.entries())
    .map(([brand, data]) => ({
      brand,
      facings: data.facings,
      products: data.products,
      percentage: totalFacings > 0 ? Math.round((data.facings / totalFacings) * 100) : 0,
    }))
    .sort((a, b) => b.facings - a.facings);

  // Stock level breakdown
  const stockCounts: Record<string, number> = { full: 0, partial: 0, low: 0, empty: 0 };
  for (const p of products) {
    if (p.stock_level && p.stock_level in stockCounts) stockCounts[p.stock_level]++;
  }
  const stockData = Object.entries(stockCounts)
    .filter(([, count]) => count > 0)
    .map(([level, count]) => ({ level, count, label: STOCK_LEVEL_LABELS[level as keyof typeof STOCK_LEVEL_LABELS] }));

  // Share of shelf fill rate
  const fillRate = analysis.estimated_capacity && analysis.estimated_capacity > 0
    ? Math.round(((analysis.total_facings || 0) / analysis.estimated_capacity) * 100)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/analyses" className="text-gray-400 hover:text-gray-600 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900 truncate">{analysis.original_name}</h1>
          <p className="text-sm text-gray-500">
            {[analysis.store_name, analysis.store_location].filter(Boolean).join(' · ') || 'Unknown store'}
            {' · '}
            {formatDate(analysis.created_at)}
          </p>
        </div>
        {analysis.status === 'complete' && (
          <div className="flex items-center gap-2">
            <Link
              href={`/analyses/${analysis.id}/edit`}
              className="flex items-center gap-1.5 text-sm border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-gray-700"
            >
              <Pencil className="w-4 h-4" />
              Edit
            </Link>
            <a
              href={`/api/export?format=csv&analysisId=${analysis.id}`}
              className="flex items-center gap-1.5 text-sm border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-gray-700"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </a>
          </div>
        )}
      </div>

      {analysis.status === 'error' && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800">Analysis Failed</p>
            <p className="text-sm text-red-600 mt-0.5">{analysis.error_message || 'Unknown error occurred.'}</p>
          </div>
        </div>
      )}

      {analysis.status === 'analyzing' && (
        <div className="flex items-center gap-3 bg-sky-50 border border-sky-200 rounded-xl p-4">
          <Clock className="w-5 h-5 text-sky-500 animate-spin" />
          <p className="text-sky-700 font-medium">Analyzing shelf image with AI...</p>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <TrendingUp className="w-4 h-4" />
            Share of Shelf
          </div>
          <p className="text-3xl font-bold text-gray-900">{brandData.length} brands</p>
          <p className="text-sm text-gray-400 mt-1">{totalFacings} total facings detected</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <CheckCircle className="w-4 h-4" />
            Shelf Fill Rate
          </div>
          <p className="text-3xl font-bold text-gray-900">{fillRate != null ? `${fillRate}%` : '—'}</p>
          <p className="text-sm text-gray-400 mt-1">
            {analysis.total_facings || 0} of {analysis.estimated_capacity || '?'} capacity filled
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <AlertCircle className="w-4 h-4" />
            Out of Stock
          </div>
          <p className="text-3xl font-bold text-gray-900">{analysis.empty_positions || 0}</p>
          <p className="text-sm text-gray-400 mt-1">empty shelf positions</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-2">Brand Share of Shelf</h2>
          {analysis.shelf_summary && <p className="text-sm text-gray-500 mb-4">{analysis.shelf_summary}</p>}
          {brandData.length > 0 ? (
            <>
              <BrandChart data={brandData} />
              <div className="mt-4 space-y-2">
                {brandData.map((b, i) => (
                  <div key={b.brand} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                      <span className="font-medium text-gray-700">{b.brand}</span>
                    </div>
                    <div className="text-gray-500 text-right">
                      <span className="font-semibold text-gray-900">{b.percentage}%</span>
                      <span className="ml-2">({b.facings} facings)</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-400 text-sm">No brand data available.</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Stock Level Distribution</h2>
          {stockData.length > 0 ? (
            <>
              <StockLevelBar data={stockData} />
              <div className="mt-4 grid grid-cols-2 gap-3">
                {Object.entries(stockCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: STOCK_LEVEL_COLORS[level as keyof typeof STOCK_LEVEL_COLORS] }} />
                    <span className="text-gray-600">{STOCK_LEVEL_LABELS[level as keyof typeof STOCK_LEVEL_LABELS]}</span>
                    <span className="ml-auto font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-400 text-sm">No stock level data available.</p>
          )}
        </div>
      </div>

      {analysis.file_type.startsWith('image/') && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Shelf Image</h2>
          <img src={`/uploads/${analysis.filename}`} alt={analysis.original_name} className="max-w-full rounded-lg border border-gray-100" />
        </div>
      )}

      {products.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Detected Products ({products.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-gray-500 font-medium pb-3 pr-4">Brand</th>
                  <th className="text-left text-gray-500 font-medium pb-3 pr-4">Product</th>
                  <th className="text-center text-gray-500 font-medium pb-3 pr-4">Facings</th>
                  <th className="text-center text-gray-500 font-medium pb-3 pr-4">Stock Level</th>
                  <th className="text-center text-gray-500 font-medium pb-3 pr-4">Shelf</th>
                  <th className="text-right text-gray-500 font-medium pb-3">Share</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-gray-900">{p.brand}</td>
                    <td className="py-3 pr-4 text-gray-600 max-w-xs truncate">{p.product_name}</td>
                    <td className="py-3 pr-4 text-center font-medium">{p.facings}</td>
                    <td className="py-3 pr-4 text-center">
                      {p.stock_level ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{
                          backgroundColor: STOCK_LEVEL_COLORS[p.stock_level] + '20',
                          color: STOCK_LEVEL_COLORS[p.stock_level],
                        }}>
                          {STOCK_LEVEL_LABELS[p.stock_level]}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3 pr-4 text-center text-gray-500 capitalize">{p.shelf_position || '—'}</td>
                    <td className="py-3 text-right text-gray-500">
                      {totalFacings > 0 ? `${Math.round((p.facings / totalFacings) * 100)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
