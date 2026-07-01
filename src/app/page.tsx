import Link from "next/link";
import { Package, ShoppingCart, Gem, Search } from "lucide-react";

const cards = [
  {
    href: "/products",
    label: "商品マスタ",
    desc: "石・パーツの単価を管理",
    icon: Package,
    color: "bg-blue-500",
  },
  {
    href: "/purchases/new",
    label: "仕入れ入力",
    desc: "仕入れ数量・単価を記録",
    icon: ShoppingCart,
    color: "bg-green-500",
  },
  {
    href: "/designs/new",
    label: "ブレス設計",
    desc: "使用玉を選んで原価・価格を計算",
    icon: Gem,
    color: "bg-purple-500",
  },
  {
    href: "/designs",
    label: "デザイン検索",
    desc: "過去のブレスデザインを検索",
    icon: Search,
    color: "bg-orange-500",
  },
];

export default function DashboardPage() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">ダッシュボード</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ href, label, desc, icon: Icon, color }) => (
          <Link
            key={href}
            href={href}
            className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex flex-col gap-3"
          >
            <div className={`${color} w-10 h-10 rounded-lg flex items-center justify-center`}>
              <Icon size={20} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-800">{label}</p>
              <p className="text-xs text-gray-500 mt-1">{desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
