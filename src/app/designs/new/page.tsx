"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Product } from "@/types";
import { Trash2, ChevronRight, CheckCircle } from "lucide-react";

type BeadItem = {
  tempId: string;
  product_id: number;
  product_name: string;
  size_mm: string | null;
  quantity: number;
  unit_cost: number;
};

const MARKUP_PRESETS = [2.0, 2.5, 3.0, 3.5, 4.0];

function fmt(n: number) {
  return n.toLocaleString("ja-JP");
}

export default function DesignNewPage() {
  const router = useRouter();

  // 玉追加
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Product[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 使用玉リスト
  const [items, setItems] = useState<BeadItem[]>([]);

  // 価格計算
  const [markupRate, setMarkupRate] = useState<number>(3.0);
  const [markupInput, setMarkupInput] = useState("3.0");
  const [adjustedPrice, setAdjustedPrice] = useState<number | null>(null);
  const [roundingNote, setRoundingNote] = useState("");

  // 保存フォーム
  const [designName, setDesignName] = useState("");
  const [designMemo, setDesignMemo] = useState("");
  const [priceReasoning, setPriceReasoning] = useState("");
  const [pricedBy, setPricedBy] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const costTotal = items.reduce((sum, i) => sum + i.unit_cost * i.quantity, 0);
  const calcPrice = Math.round(costTotal * markupRate);
  const finalPrice = adjustedPrice ?? calcPrice;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) { setCandidates([]); setShowDropdown(false); return; }
    const timer = setTimeout(async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("products")
        .select("*")
        .or(`name.ilike.%${query}%,alias.ilike.%${query}%,id.eq.${isNaN(Number(query)) ? 0 : Number(query)}`)
        .limit(10);
      setCandidates(data ?? []);
      setShowDropdown(true);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const addBead = (p: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === p.id);
      if (existing) {
        return prev.map((i) => i.product_id === p.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, {
        tempId: crypto.randomUUID(),
        product_id: p.id,
        product_name: p.name,
        size_mm: p.size_mm,
        quantity: 1,
        unit_cost: p.unit_price ?? 0,
      }];
    });
    setQuery("");
    setShowDropdown(false);
  };

  const updateQty = (tempId: string, qty: number) => {
    if (qty < 1) return;
    setItems((prev) => prev.map((i) => i.tempId === tempId ? { ...i, quantity: qty } : i));
  };

  const updateUnitCost = (tempId: string, cost: number) => {
    setItems((prev) => prev.map((i) => i.tempId === tempId ? { ...i, unit_cost: cost } : i));
  };

  const removeItem = (tempId: string) => {
    setItems((prev) => prev.filter((i) => i.tempId !== tempId));
  };

  const applyMarkup = (rate: number) => {
    setMarkupRate(rate);
    setMarkupInput(rate.toString());
    setAdjustedPrice(null);
    setRoundingNote("");
  };

  const handleMarkupInput = (v: string) => {
    setMarkupInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n > 0) setMarkupRate(n);
  };

  const roundTo = (unit: number) => {
    const rounded = Math.ceil(calcPrice / unit) * unit;
    setAdjustedPrice(rounded);
    if (!roundingNote) setRoundingNote(`¥${fmt(calcPrice)} → ¥${fmt(rounded)}（${unit}円単位切り上げ）`);
  };

  const handleSave = async () => {
    if (!designName.trim()) { setSaveError("ブレス名を入力してください"); return; }
    if (items.length === 0) { setSaveError("玉を1粒以上追加してください"); return; }

    setSaving(true);
    setSaveError("");
    const supabase = createClient();

    const { data: design, error: designErr } = await supabase
      .from("bracelet_designs")
      .insert({
        name: designName.trim(),
        memo: designMemo || null,
        cost_total: costTotal,
        markup_rate: markupRate,
        rounding_note: roundingNote || null,
        price: finalPrice,
        price_reasoning: priceReasoning || null,
        priced_by: pricedBy || null,
        priced_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (designErr || !design) {
      setSaveError(designErr?.message ?? "保存に失敗しました");
      setSaving(false);
      return;
    }

    const { error: itemsErr } = await supabase.from("design_items").insert(
      items.map((i) => ({
        design_id: design.id,
        product_id: i.product_id,
        product_name: i.product_name,
        size_mm: i.size_mm,
        quantity: i.quantity,
        unit_cost: i.unit_cost,
      }))
    );

    setSaving(false);
    if (itemsErr) {
      setSaveError(itemsErr.message);
    } else {
      router.push(`/designs/${design.id}`);
    }
  };

  const inputClass = "border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500";

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">ブレス設計・価格設定</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左カラム：玉追加＋リスト */}
        <div className="lg:col-span-2 space-y-4">
          {/* 玉追加 */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-700 mb-3">玉を追加</h3>
            <div className="relative" ref={dropdownRef}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="商品名またはIDで検索"
                className={`w-full ${inputClass}`}
              />
              {showDropdown && candidates.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {candidates.map((p) => (
                    <li
                      key={p.id}
                      onClick={() => addBead(p)}
                      className="px-3 py-2 text-sm hover:bg-purple-50 cursor-pointer flex justify-between"
                    >
                      <span>{p.name}{p.size_mm ? ` (${p.size_mm})` : ""}</span>
                      <span className="text-gray-400 text-xs">¥{p.unit_price?.toLocaleString("ja-JP") ?? "—"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* 使用玉リスト */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
              <h3 className="font-semibold text-gray-700">使用玉リスト</h3>
            </div>
            {items.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">玉を追加してください</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">商品名</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">サイズ</th>
                        <th className="text-center px-4 py-2 text-xs font-semibold text-gray-500">粒数</th>
                        <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">単価</th>
                        <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">小計</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((item) => (
                        <tr key={item.tempId}>
                          <td className="px-4 py-2 font-medium text-gray-800">{item.product_name}</td>
                          <td className="px-4 py-2 text-gray-500">{item.size_mm ?? "—"}</td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              value={item.quantity}
                              min={1}
                              onChange={(e) => updateQty(item.tempId, parseInt(e.target.value) || 1)}
                              className="w-16 text-center border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <input
                              type="number"
                              value={item.unit_cost}
                              min={0}
                              onChange={(e) => updateUnitCost(item.tempId, parseFloat(e.target.value) || 0)}
                              className="w-24 text-right border border-gray-300 rounded px-2 py-1 text-sm"
                            />
                          </td>
                          <td className="px-4 py-2 text-right font-medium text-gray-700">
                            ¥{fmt(item.unit_cost * item.quantity)}
                          </td>
                          <td className="px-4 py-2">
                            <button onClick={() => removeItem(item.tempId)} className="text-red-400 hover:text-red-600">
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-blue-50 border-t-2 border-blue-200">
                        <td colSpan={4} className="px-4 py-3 font-bold text-gray-700">材料原価合計</td>
                        <td className="px-4 py-3 text-right font-bold text-blue-700 text-base">¥{fmt(costTotal)}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 右カラム：価格計算 */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-4">価格計算</h3>

            <div className="mb-4 bg-blue-50 rounded-lg p-3 text-center">
              <p className="text-xs text-blue-500 mb-1">材料原価合計</p>
              <p className="text-2xl font-bold text-blue-700">¥{fmt(costTotal)}</p>
            </div>

            <div className="mb-4">
              <p className="text-xs font-medium text-gray-600 mb-2">掛け率</p>
              <div className="flex flex-wrap gap-2 mb-2">
                {MARKUP_PRESETS.map((r) => (
                  <button
                    key={r}
                    onClick={() => applyMarkup(r)}
                    className={`px-3 py-1.5 text-sm rounded border font-medium transition-colors ${
                      markupRate === r && !adjustedPrice
                        ? "bg-purple-600 text-white border-purple-600"
                        : "border-gray-300 text-gray-600 hover:border-purple-400"
                    }`}
                  >
                    {r}倍
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={markupInput}
                  step={0.1}
                  min={0.1}
                  onChange={(e) => handleMarkupInput(e.target.value)}
                  className={`w-24 ${inputClass}`}
                />
                <span className="text-sm text-gray-500">倍（手動）</span>
              </div>
            </div>

            <div className="mb-4 flex items-center gap-2 text-sm text-gray-500">
              <span className="bg-blue-50 text-blue-700 rounded px-2 py-1 font-medium">¥{fmt(costTotal)}</span>
              <ChevronRight size={14} />
              <span className="bg-purple-50 text-purple-700 rounded px-2 py-1 font-medium">×{markupRate}</span>
              <ChevronRight size={14} />
              <span className="bg-gray-100 text-gray-700 rounded px-2 py-1 font-medium">¥{fmt(calcPrice)}</span>
            </div>

            <div className="mb-4">
              <p className="text-xs font-medium text-gray-600 mb-2">端数調整</p>
              <div className="flex gap-2 mb-2">
                <button onClick={() => roundTo(100)} className="flex-1 py-1.5 text-xs border rounded hover:bg-gray-50">100円単位</button>
                <button onClick={() => roundTo(1000)} className="flex-1 py-1.5 text-xs border rounded hover:bg-gray-50">1000円単位</button>
              </div>
              <input
                type="number"
                value={adjustedPrice ?? ""}
                placeholder="手動入力（税込）"
                onChange={(e) => setAdjustedPrice(e.target.value ? parseInt(e.target.value) : null)}
                className={`w-full ${inputClass} mb-2`}
              />
              <input
                type="text"
                value={roundingNote}
                placeholder="端数調整メモ"
                onChange={(e) => setRoundingNote(e.target.value)}
                className={`w-full ${inputClass}`}
              />
            </div>

            <div className="bg-purple-50 rounded-lg p-3 text-center">
              <p className="text-xs text-purple-500 mb-1">販売価格（税込）</p>
              <p className="text-3xl font-bold text-purple-700">¥{fmt(finalPrice)}</p>
            </div>
          </div>

          {/* 保存フォーム */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-4">保存</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">ブレス名 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={designName}
                  onChange={(e) => setDesignName(e.target.value)}
                  placeholder="例: ラピスラズリ×水晶 8mm"
                  className={`w-full ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">メモ（任意）</label>
                <textarea
                  value={designMemo}
                  onChange={(e) => setDesignMemo(e.target.value)}
                  rows={2}
                  className={`w-full ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">価格決定の理由（任意）</label>
                <input
                  type="text"
                  value={priceReasoning}
                  onChange={(e) => setPriceReasoning(e.target.value)}
                  placeholder="例: 市場相場・類似品を参考"
                  className={`w-full ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">担当者名（任意）</label>
                <input
                  type="text"
                  value={pricedBy}
                  onChange={(e) => setPricedBy(e.target.value)}
                  className={`w-full ${inputClass}`}
                />
              </div>
            </div>
            {saveError && <p className="mt-2 text-red-500 text-xs">{saveError}</p>}
            <button
              onClick={handleSave}
              disabled={saving}
              className="mt-4 w-full bg-purple-600 text-white font-bold py-3 rounded hover:bg-purple-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {saving ? "保存中..." : <><CheckCircle size={16} />保存する</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
