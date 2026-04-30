'use client';
import { useState, useEffect } from 'react';
import { Download, FileJson, FileSpreadsheet, Database } from 'lucide-react';

type Analysis = {
  id: string;
  original_name: string;
  store_name: string | null;
  store_location: string | null;
  created_at: string;
  status: string;
  product_count: number;
};

export default function ExportPage() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [selectedId, setSelectedId] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analyses')
      .then(r => r.json())
      .then(data => { setAnalyses(data.filter((a: Analysis) => a.status === 'complete')); setLoading(false); });
  }, []);

  const download = (format: 'csv' | 'json') => {
    const params = new URLSearchParams({ format });
    if (selectedId !== 'all') params.set('analysisId', selectedId);
    window.location.href = `/api/export?${params}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Export Data</h1>
        <p className="text-gray-500 mt-1">Download your shelf analytics data for external use or resale</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Analysis</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          >
            <option value="all">All completed analyses</option>
            {analyses.map(a => (
              <option key={a.id} value={a.id}>
                {a.original_name} — {[a.store_name, a.store_location].filter(Boolean).join(', ') || 'Unknown store'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => download('csv')}
            disabled={loading || analyses.length === 0}
            className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-sky-300 hover:bg-sky-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet className="w-8 h-8 text-green-500" />
            <div className="text-center">
              <p className="font-semibold text-gray-900">CSV Export</p>
              <p className="text-xs text-gray-400 mt-0.5">For Excel, Google Sheets, BI tools</p>
            </div>
            <span className="flex items-center gap-1 text-sm font-medium text-sky-600">
              <Download className="w-3 h-3" /> Download .csv
            </span>
          </button>

          <button
            onClick={() => download('json')}
            disabled={loading || analyses.length === 0}
            className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-sky-300 hover:bg-sky-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileJson className="w-8 h-8 text-sky-500" />
            <div className="text-center">
              <p className="font-semibold text-gray-900">JSON Export</p>
              <p className="text-xs text-gray-400 mt-0.5">For APIs, dashboards, programmatic use</p>
            </div>
            <span className="flex items-center gap-1 text-sm font-medium text-sky-600">
              <Download className="w-3 h-3" /> Download .json
            </span>
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-6 text-white">
        <div className="flex items-start gap-3">
          <Database className="w-6 h-6 text-sky-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-lg">Data Fields Included</h3>
            <p className="text-slate-300 text-sm mt-1">Each exported record contains:</p>
            <ul className="mt-3 grid grid-cols-2 gap-1 text-sm text-slate-300">
              {[
                'Analysis ID', 'Store Name', 'Store Location', 'Shelf Summary',
                'Total Facings', 'Shelf Capacity', 'Empty Positions', 'Analysis Date',
                'Brand', 'Product Name', 'Facings Count', 'Stock Level',
                'Shelf Position', 'AI Confidence'
              ].map(field => (
                <li key={field} className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  {field}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
