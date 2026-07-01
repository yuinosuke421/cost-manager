"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BraceletDesign, DesignItem, PriceHistory } from "@/types";
import { ArrowLeft, ChevronRight } from "lucide-react";

function fmt(n: number | null | undefined) {
  if (n == null) return "—";
  return `¥${n.toLocaleString("ja-JP")}`;
}

function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function fmtDateTime(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleString("ja-JP", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

export default function DesignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [design, setDesign] = useState<BraceletDesign | null>(null);
  const [items, setItems] = useState<DesignItem[]>([]);
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAll = async () => {
      const supabase = createClient();
      const [dRes, iRes, hRes] = await Promise.all([
        supabase.from("bracelet_designs").select("*").eq("id", id).single(),
        supabase.from("design_items").select("*").eq("design_id", id).order("id"),
        supabase.from("price_history").select("*").eq("design_id", id).order("changed_at"),
      ]);
      setLoading(false);
      if (dRes.error) { setError(dRes.error.message); return; }
      setDesign(dRes.data);
      setItems(iRes.data ?? []);
      setHistory(hRes.data ?? []);
    };
    fetchAll();
  }, [id]);

  if (loading) return <div className="p-8 text-center text-gray-400">読み込み中...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!design) return <div className="p-8 text-center text-gray-400">デザインが見つかりません</div>;

  const calcRaw = design.cost_total != null && design.markup_rate != null
    ? Math.round(design.cost_total * design.markup_rate)
    : null;
  const hasRounding = design.price != null && calcRaw != null && design.price !== calcRaw;

  return (
    <div>
      <button
        onClick={() => router.push("/designs")}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <ArrowLeft size={15} />
        デザイン一覧へ
      </button>

      <div className="space-y-5">
        {/* カード①：基本情報 */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-3">
            <h2 className="text-2xl font-bold text-gray-800">{design.name}</h2>
            <span className="bg-gray-100 text-gray-600 text-xs font-semibold px-2 py-1 rounded">v{design.version}</span>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-3">
            <span>作成日: {fmtDate(design.created_at)}</span>
            <span>更新日: {fmtDate(design.updated_at)}</span>
          </div>
          {design.memo && <p className="text-gray-600 text-sm bg-gray-50 rounded p-3">{design.memo}</p>}
        </div>

        {/* カード②：材料原価の内訳 */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-700">材料原価の内訳</h3>
            <p className="text-xs text-gray-400 mt-0.5">※保存時点の単価を記録</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">商品名</th>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">サイズ</th>
                  <th className="text-center px-4 py-2 text-xs font-semibold text-gray-500">粒数</th>
                  <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">単価</th>
                  <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">小計</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2 font-medium text-gray-800">{item.product_name}</td>
                    <td className="px-4 py-2 text-gray-500">{item.size_mm ?? "—"}</td>
                    <td className="px-4 py-2 text-center text-gray-700">{item.quantity}</td>
                    <td className="px-4 py-2 text-right text-gray-700">{fmt(item.unit_cost)}</td>
                    <td className="px-4 py-2 text-right font-medium text-gray-700">{fmt(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-blue-50 border-t-2 border-blue-200">
                  <td colSpan={4} className="px-4 py-3 font-bold text-gray-700">材料原価合計</td>
                  <td className="px-4 py-3 text-right font-bold text-blue-700 text-base">{fmt(design.cost_total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* カード③：価格決定ロジック */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-700 mb-5">価格決定ロジック</h3>

          {/* 計算フロー */}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center min-w-[110px]">
              <p className="text-xs text-blue-400 mb-1">材料原価合計</p>
              <p className="text-lg font-bold text-blue-700">{fmt(design.cost_total)}</p>
            </div>
            <ChevronRight size={20} className="text-gray-400" />
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-center min-w-[90px]">
              <p className="text-xs text-purple-400 mb-1">掛け率</p>
              <p className="text-lg font-bold text-purple-700">×{design.markup_rate ?? "—"}</p>
            </div>
            <ChevronRight size={20} className="text-gray-400" />
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center min-w-[110px]">
              <p className="text-xs text-gray-400 mb-1">計算値</p>
              <p className="text-lg font-bold text-gray-700">{fmt(calcRaw)}</p>
            </div>
            {hasRounding && (
              <>
                <ChevronRight size={20} className="text-gray-400" />
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center min-w-[110px]">
                  <p className="text-xs text-amber-400 mb-1">端数調整後</p>
                  <p className="text-lg font-bold text-amber-700">{fmt(design.price)}</p>
                </div>
              </>
            )}
            <ChevronRight size={20} className="text-gray-400" />
            <div className="bg-green-50 border border-green-300 rounded-lg p-4 text-center min-w-[120px]">
              <p className="text-xs text-green-500 mb-1">販売価格（税込）</p>
              <p className="text-2xl font-bold text-green-700">{fmt(design.price)}</p>
            </div>
          </div>

          {design.rounding_note && (
            <div className="bg-amber-50 border border-amber-100 rounded p-3 text-sm text-amber-700 mb-4">
              端数調整: {design.rounding_note}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            {design.price_reasoning && (
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-400 mb-1">価格決定の理由</p>
                <p className="text-gray-700">{design.price_reasoning}</p>
              </div>
            )}
            {design.priced_by && (
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-400 mb-1">設定者</p>
                <p className="text-gray-700">{design.priced_by}</p>
              </div>
            )}
            {design.priced_at && (
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-400 mb-1">設定日</p>
                <p className="text-gray-700">{fmtDateTime(design.priced_at)}</p>
              </div>
            )}
          </div>
        </div>

        {/* カード④：価格変更履歴 */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-700 mb-4">価格変更履歴</h3>
          {history.length === 0 ? (
            <p className="text-sm text-gray-400">価格変更履歴なし（初回設定のまま）</p>
          ) : (
            <div className="space-y-3">
              {history.map((h, idx) => (
                <div key={h.id} className="flex items-start gap-3 border-l-2 border-gray-200 pl-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-400">{fmtDateTime(h.changed_at)}</span>
                      {idx === history.length - 1 && (
                        <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded">現在</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-700">
                      {fmt(h.old_price)} → <strong>{fmt(h.new_price)}</strong>
                      {h.old_markup_rate != null && h.new_markup_rate != null && h.old_markup_rate !== h.new_markup_rate && (
                        <span className="text-gray-400 ml-2">（掛け率: {h.old_markup_rate}→{h.new_markup_rate}）</span>
                      )}
                    </div>
                    {h.reason && <p className="text-xs text-gray-400 mt-0.5">理由: {h.reason}</p>}
                    {h.changed_by && <p className="text-xs text-gray-400">担当: {h.changed_by}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
