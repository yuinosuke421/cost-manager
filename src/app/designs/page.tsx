"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BraceletDesign } from "@/types";
import { Search } from "lucide-react";

export default function DesignsPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [designs, setDesigns] = useState<BraceletDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDesigns = useCallback(async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    let query = supabase
      .from("bracelet_designs")
      .select("*")
      .order("created_at", { ascending: false });

    if (keyword.trim()) {
      query = query.or(`name.ilike.%${keyword}%,memo.ilike.%${keyword}%`);
    }

    const { data, error: err } = await query;
    setLoading(false);
    if (err) { setError(err.message); return; }
    setDesigns(data ?? []);
  }, [keyword]);

  useEffect(() => {
    fetchDesigns();
  }, [fetchDesigns]);

  const fmt = (n: number | null) => n != null ? `¥${n.toLocaleString("ja-JP")}` : "—";
  const fmtDate = (s: string) => new Date(s).toLocaleDateString("ja-JP");

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">デザイン検索</h2>
        <button
          onClick={() => router.push("/designs/new")}
          className="bg-purple-600 text-white text-sm font-bold px-4 py-2 rounded hover:bg-purple-700 transition-colors"
        >
          + 新規作成
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="ブレス名・メモで検索"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded p-3 mb-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">読み込み中...</div>
        ) : designs.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            {keyword ? "該当するデザインが見つかりません" : "デザインがありません"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">ブレス名</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Ver</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">原価</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">販売価格</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">作成日</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {designs.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => router.push(`/designs/${d.id}`)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {d.name}
                      {d.memo && <span className="ml-2 text-xs text-gray-400">{d.memo.slice(0, 30)}</span>}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-500">v{d.version}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{fmt(d.cost_total)}</td>
                    <td className="px-4 py-3 text-right font-bold text-purple-700">{fmt(d.price)}</td>
                    <td className="px-4 py-3 text-gray-500">{fmtDate(d.created_at)}</td>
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
