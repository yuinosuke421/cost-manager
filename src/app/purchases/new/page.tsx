"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Product } from "@/types";
import { CheckCircle } from "lucide-react";

export default function PurchaseNewPage() {
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [form, setForm] = useState({
    quantity: "",
    unit_cost: "",
    purchased_at: new Date().toISOString().slice(0, 10),
    memo: "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    if (!query.trim()) {
      setCandidates([]);
      setShowDropdown(false);
      return;
    }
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

  const selectProduct = (p: Product) => {
    setSelected(p);
    setQuery(p.name);
    setForm((f) => ({ ...f, unit_cost: p.unit_price?.toString() ?? "" }));
    setShowDropdown(false);
  };

  const handleSave = async () => {
    if (!selected) { setError("商品を選択してください"); return; }
    if (!form.quantity || isNaN(Number(form.quantity))) { setError("数量を入力してください"); return; }
    if (!form.unit_cost || isNaN(Number(form.unit_cost))) { setError("仕入れ単価を入力してください"); return; }
    if (!form.purchased_at) { setError("仕入れ日を入力してください"); return; }

    setSaving(true);
    setError("");
    const supabase = createClient();
    const { error: err } = await supabase.from("purchases").insert({
      product_id: selected.id,
      quantity: parseInt(form.quantity),
      unit_cost: parseFloat(form.unit_cost),
      purchased_at: form.purchased_at,
      memo: form.memo || null,
    });
    setSaving(false);
    if (err) {
      setError(err.message);
    } else {
      setSaved(true);
      setSelected(null);
      setQuery("");
      setForm({ quantity: "", unit_cost: "", purchased_at: new Date().toISOString().slice(0, 10), memo: "" });
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const inputClass = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">仕入れ入力</h2>

      {saved && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded p-3 mb-4 text-sm flex items-center gap-2">
          <CheckCircle size={16} />
          仕入れを登録しました
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded p-3 mb-4 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-w-lg">
        <div className="mb-5">
          <label className={labelClass}>商品</label>
          <div className="relative" ref={dropdownRef}>
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelected(null); }}
              placeholder="商品名またはIDで検索"
              className={inputClass}
            />
            {showDropdown && candidates.length > 0 && (
              <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded shadow-lg mt-1 max-h-48 overflow-y-auto">
                {candidates.map((p) => (
                  <li
                    key={p.id}
                    onClick={() => selectProduct(p)}
                    className="px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer flex justify-between"
                  >
                    <span>{p.name}{p.size_mm ? ` (${p.size_mm})` : ""}</span>
                    <span className="text-gray-400 text-xs">ID:{p.id}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {selected && (
            <p className="mt-1 text-xs text-blue-600">
              選択中: {selected.name} — 現在の単価: ¥{selected.unit_price?.toLocaleString("ja-JP") ?? "未設定"}
            </p>
          )}
        </div>

        <div className="mb-5">
          <label className={labelClass}>仕入れ数量</label>
          <input
            type="number"
            value={form.quantity}
            onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
            placeholder="例: 50"
            className={inputClass}
          />
        </div>

        <div className="mb-5">
          <label className={labelClass}>仕入れ単価（円）</label>
          <input
            type="number"
            value={form.unit_cost}
            onChange={(e) => setForm((f) => ({ ...f, unit_cost: e.target.value }))}
            placeholder="例: 3500"
            className={inputClass}
          />
        </div>

        <div className="mb-5">
          <label className={labelClass}>仕入れ日</label>
          <input
            type="date"
            value={form.purchased_at}
            onChange={(e) => setForm((f) => ({ ...f, purchased_at: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="mb-6">
          <label className={labelClass}>メモ（任意）</label>
          <textarea
            value={form.memo}
            onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
            rows={3}
            placeholder="仕入れ先・ロット番号など"
            className={inputClass}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-green-600 text-white font-bold py-3 rounded hover:bg-green-700 transition-colors disabled:opacity-60"
        >
          {saving ? "登録中..." : "登録する"}
        </button>
      </div>
    </div>
  );
}
