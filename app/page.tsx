import Link from 'next/link';
import { getDb } from '@/lib/db';
import { formatDate } from '@/lib/utils';
import { Upload, TrendingUp, Package, AlertCircle, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function Dashboard() {
  const db = getDb();

  const totalAnalyses = (db.prepare('SELECT COUNT(*) as count FROM analyses').get() as { count: number }).count;
  const completeAnalyses = (db.prepare("SELECT COUNT(*) as count FROM analyses WHERE status = 'complete'").get() as { count: number }).count;
  const totalProducts = (db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number }).count;
  const totalBrands = (db.prepare('SELECT COUNT(DISTINCT brand) as count FROM products').get() as { count: number }).count;

  const recentAnalyses = db.prepare(`
    SELECT a.*, COUNT(p.id) as product_count
    FROM analyses a
    LEFT JOIN products p ON p.analysis_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
    LIMIT 5
  `).all() as Array<{ id: string; original_name: string; status: string; store_name: string | null; store_location: string | null; created_at: string; product_count: number; total_facings: number | null }>;

  const topBrands = db.prepare(`
    SELECT brand, SUM(facings) as total_facings, COUNT(*) as product_count
    FROM products
    GROUP BY brand
    ORDER BY total_facings DESC
    LIMIT 5
  `).all() as Array<{ brand: string; total_facings: number; product_count: number }>;

  const stats = [
    { label: 'Total Analyses', value: totalAnalyses, icon: TrendingUp, color: 'text-sky-600 bg-sky-50' },
    { label: 'Completed', value: completeAnalyses, icon: Package, color: 'text-green-600 bg-green-50' },
    { label: 'Products Tracked', value: totalProducts, icon: Package, color: 'text-violet-600 bg-violet-50' },
    { label: 'Brands Detected', value: totalBrands, icon: AlertCircle, color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Singapore supermarket shelf analytics</p>
        </div>
        <Link href="/upload" className="flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-lg hover:bg-sky-700 transition-colors font-medium">
          <Upload className="w-4 h-4" />
          New Analysis
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
              </div>
              <div className={`p-2.5 rounded-lg ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Recent Analyses</h2>
            <Link href="/analyses" className="text-sm text-sky-600 hover:text-sky-700 flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {recentAnalyses.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p>No analyses yet.</p>
              <Link href="/upload" className="text-sky-600 hover:underline text-sm mt-2 block">Upload your first shelf image</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAnalyses.map((a) => (
                <Link key={a.id} href={`/analyses/${a.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-gray-900 truncate max-w-[200px]">{a.original_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{a.store_name || 'Unknown store'} · {formatDate(a.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      a.status === 'complete' ? 'bg-green-100 text-green-700' :
                      a.status === 'analyzing' ? 'bg-sky-100 text-sky-700' :
                      a.status === 'error' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {a.status}
                    </span>
                    {a.product_count > 0 && <span className="text-xs text-gray-400">{a.product_count} products</span>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Top Brands by Facings</h2>
          {topBrands.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p>No brand data yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topBrands.map((brand, i) => {
                const maxFacings = topBrands[0].total_facings;
                const pct = Math.round((brand.total_facings / maxFacings) * 100);
                const colors = ['bg-sky-500', 'bg-violet-500', 'bg-amber-500', 'bg-green-500', 'bg-red-500'];
                return (
                  <div key={brand.brand}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium text-gray-700">{brand.brand}</span>
                      <span className="text-gray-500">{brand.total_facings} facings</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${colors[i % colors.length]} rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
