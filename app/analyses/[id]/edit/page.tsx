'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Trash2, Save, ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { nanoid } from 'nanoid';

type Product = {
  id: string;
  brand: string;
  product_name: string;
  facings: number;
  stock_level: string;
  shelf_position: string;
  confidence: number | null;
};

const STOCK_LEVELS = ['full', 'partial', 'low', 'empty'];
const SHELF_POSITIONS = ['top', 'middle', 'bottom', 'unknown'];

export default function EditAnalysis() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [products, setProducts] = useState<Product[]>([]);
  const [analysisName, setAnalysisName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/analyses/${id}`)
      .then(r => r.json())
      .then(data => {
        setProducts(data.products || []);
        setAnalysisName(data.analysis?.original_name || '');
        setLoading(false);
      });
  }, [id]);

  const updateProduct = (index: number, field: keyof Product, value: string | number) => {
    setProducts(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const addRow = () => {
    setProducts(prev => [...prev, {
      id: nanoid(),
      brand: '',
      product_name: '',
      facings: 1,
      stock_level: 'full',
      shelf_position: 'unknown',
      confidence: null,
    }]);
  };

  const removeRow = (index: number) => {
    setProducts(prev => prev.filter((_, i) => i !== index));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/analyses/${id}/products`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products }),
      });
      if (!res.ok) throw new Error('Save failed');
      router.push(`/analyses/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-16 text-gray-400">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/analyses/${id}`} className="text-gray-400 hover:text-gray-600 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">Edit Analysis</h1>
          <p className="text-sm text-gray-500 truncate">{analysisName}</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors font-medium text-sm"
        >
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 rounded-lg px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
        Correct any AI mistakes here. Add missing products, fix brand names, adjust facing counts, or remove incorrect detections.
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left text-gray-500 font-medium px-4 py-3 w-32">Brand</th>
                <th className="text-left text-gray-500 font-medium px-4 py-3">Product Name</th>
                <th className="text-center text-gray-500 font-medium px-4 py-3 w-20">Facings</th>
                <th className="text-center text-gray-500 font-medium px-4 py-3 w-28">Stock Level</th>
                <th className="text-center text-gray-500 font-medium px-4 py-3 w-24">Shelf</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={p.id} className="border-b border-gray-50">
                  <td className="px-4 py-2">
                    <input
                      value={p.brand}
                      onChange={e => updateProduct(i, 'brand', e.target.value)}
                      placeholder="Brand"
                      className="w-full border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-sky-400"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      value={p.product_name}
                      onChange={e => updateProduct(i, 'product_name', e.target.value)}
                      placeholder="Product name & variant"
                      className="w-full border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-sky-400"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min={0}
                      value={p.facings}
                      onChange={e => updateProduct(i, 'facings', parseInt(e.target.value) || 0)}
                      className="w-full border border-gray-200 rounded px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-sky-400"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={p.stock_level}
                      onChange={e => updateProduct(i, 'stock_level', e.target.value)}
                      className="w-full border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-sky-400"
                    >
                      {STOCK_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={p.shelf_position}
                      onChange={e => updateProduct(i, 'shelf_position', e.target.value)}
                      className="w-full border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-sky-400"
                    >
                      {SHELF_POSITIONS.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <button
                      onClick={() => removeRow(i)}
                      className="p-1 text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-50">
          <button
            onClick={addRow}
            className="flex items-center gap-1.5 text-sm text-sky-600 hover:text-sky-700 font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add product
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-400">{products.length} products · {products.reduce((s, p) => s + p.facings, 0)} total facings</p>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 bg-sky-600 text-white px-6 py-2 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors font-medium"
        >
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </button>
      </div>
    </div>
  );
}
