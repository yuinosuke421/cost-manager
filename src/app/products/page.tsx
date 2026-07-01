"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Product } from "@/types";
import { Search, X } from "lucide-react";

function fmt(n: number | null) {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString("ja-JP");
}

function EditModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: product.name,
    size_mm: product.size_mm ?? "",
    unit_price: product.unit_price?.toString() ?? "",
    alias: product.alias ?? "",
    count_per_strand: product.count_per_strand?.toString() ?? "",
    cost_per_bead: product.cost_per_bead?.toString() ?? "",
    retail_per_bead: product.retail_per_bead?.toString() ?? "",
    single_bead_price: product.single_bead_price?.toString() ?? "",
    ten_bead_price: product.ten_bead_price?.toString() ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { error: err } = await supabase
      .from("products")
      .update({
        name: form.name,
        size_mm: form.size_mm || null,
        unit_price: form.unit_price ? parseFloat(form.unit_price) : null,
        alias: form.alias || null,
        count_per_strand: form.count_per_strand ? parseFloat(form.count_per_strand) : null,
        cost_per_bead: form.cost_per_bead ? parseFloat(form.cost_per_bead) : null,
        retail_per_bead: form.retail_per_bead ? parseFloat(form.retail_per_bead) : null,
        single_bead_price: form.single_bead_price ? parseFloat(form.single_bead_price) : null,
        ten_bead_price: form.ten_bead_price ? parseFloat(form.ten_bead_price) : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", product.id);
    setSaving(false);
    if (err) {
      setError(err.message);
    } else {
      onSaved();
    }
  };

  const field = (label: string, key: keyof typeof form) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type="text"
        value={form[key]}
        onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-bold text-gray-800">商品編集 — ID: {product.id}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="col-span-2">{field("商品名", "name")}</div>
          {field("サイズ (mm)", "size_mm")}
          {field("単価（税抜）", "unit_price")}
          {field("別名", "alias")}
          {field("1連の数", "count_per_strand")}
          {field("1粒原価", "cost_per_bead")}
          {field("1粒上代", "retail_per_bead")}
          {field("バラ1粒価格", "single_bead_price")}
          {field("バラ10粒価格", "ten_bead_price")}
        </div>
        {error && <p className="px-6 text-red-500 text-sm">{error}</p>}
        <div className="px-6 py-4 border-t flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border rounded hover:bg-gray-50"
          >
            キャンセル
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "保存中..." : "保存"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState("");

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    let query = supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (keyword.trim()) {
      query = query.or(
        `name.ilike.%${keyword}%,alias.ilike.%${keyword}%,size_mm.ilike.%${keyword}%`
      );
    }

    const { data, error: err } = await query;
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      setProducts(data ?? []);
    }
  }, [keyword]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">商品マスタ</h2>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="商品名・別名・サイズで絞り込み"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {keyword && (
          <button
            onClick={() => setKeyword("")}
            className="px-3 py-2 text-sm text-gray-500 border rounded hover:bg-gray-50"
          >
            クリア
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded p-3 mb-4 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">読み込み中...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            {keyword ? "該当する商品が見つかりません" : "商品がありません"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">商品名</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">サイズ</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">単価（税抜）</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">1粒上代</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">別名</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setEditing(p)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-gray-500">{p.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                    <td className="px-4 py-3 text-gray-600">{p.size_mm ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-gray-700">¥{fmt(p.unit_price)}</td>
                    <td className="px-4 py-3 text-right text-gray-700">¥{fmt(p.retail_per_bead)}</td>
                    <td className="px-4 py-3 text-gray-500">{p.alias ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <EditModal
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            fetchProducts();
          }}
        />
      )}
    </div>
  );
}
