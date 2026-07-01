"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type InventoryRow = {
  product_id: number;
  name: string;
  size_mm: string | null;
  total_quantity: number;
  avg_cost: number;
};

export default function InventoryPage() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetch = async () => {
      const supabase = createClient();
      const { data, error: err } = await supabase
        .from("purchases")
        .select("product_id, quantity, unit_cost, products(name, size_mm)");
      setLoading(false);
      if (err) { setError(err.message); return; }

      const map = new Map<number, { name: string; size_mm: string | null; qty: number; cost: number }>();
      for (const row of data ?? []) {
        const pid = row.product_id as number;
        const p = (Array.isArray(row.products) ? row.products[0] : row.products) as { name: string; size_mm: string | null } | null;
        const existing = map.get(pid);
        if (existing) {
          existing.qty += row.quantity;
          existing.cost += row.unit_cost * row.quantity;
        } else {
          map.set(pid, { name: p?.name ?? "不明", size_mm: p?.size_mm ?? null, qty: row.quantity, cost: row.unit_cost * row.quantity });
        }
      }

      const result: InventoryRow[] = Array.from(map.entries()).map(([pid, v]) => ({
        product_id: pid,
        name: v.name,
        size_mm: v.size_mm,
        total_quantity: v.qty,
        avg_cost: v.qty > 0 ? v.cost / v.qty : 0,
      }));
      result.sort((a, b) => a.product_id - b.product_id);
      setRows(result);
    };
    fetch();
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">在庫管理</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded p-3 mb-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">読み込み中...</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-gray-400">仕入れデータがありません</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">商品ID</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">商品名</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">サイズ</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">仕入れ合計数</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">平均仕入単価</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.product_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{r.product_id}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{r.name}</td>
                    <td className="px-4 py-3 text-gray-600">{r.size_mm ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{r.total_quantity.toLocaleString("ja-JP")} 粒</td>
                    <td className="px-4 py-3 text-right text-gray-700">¥{Math.round(r.avg_cost).toLocaleString("ja-JP")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
