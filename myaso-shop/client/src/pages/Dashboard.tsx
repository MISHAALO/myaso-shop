import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Users, ShoppingBag, TrendingUp, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

interface Stats {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
  topProducts: { name: string; qty: number }[];
}

function StatCard({ title, value, icon: Icon, sub, color }: {
  title: string; value: string | number; icon: any; sub?: string; color: string
}) {
  return (
    <Card data-testid={`card-stat-${title}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{title}</p>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
            <Icon size={16} />
          </div>
        </div>
        <p className="text-2xl font-bold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["/api/stats"],
    queryFn: () => apiRequest("GET", "/api/stats").then(r => r.json()),
  });

  const { data: orders } = useQuery<any[]>({
    queryKey: ["/api/orders"],
    queryFn: () => apiRequest("GET", "/api/orders").then(r => r.json()),
  });

  const recentOrders = orders?.slice(0, 5) ?? [];

  const formatMoney = (n: number) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);

  const statusClass: Record<string, string> = {
    "новый": "status-новый",
    "в обработке": "status-в-обработке",
    "выполнен": "status-выполнен",
    "отменён": "status-отменён",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Дашборд</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Сводка по магазину</p>
      </div>

      {/* Stats */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Клиенты" value={stats?.totalUsers ?? 0} icon={Users} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
          <StatCard title="Заказы" value={stats?.totalOrders ?? 0} icon={ShoppingBag} color="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" />
          <StatCard title="Выручка" value={formatMoney(stats?.totalRevenue ?? 0)} icon={TrendingUp} sub="выполненные заказы" color="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" />
          <StatCard title="Позиций" value={13} icon={Package} sub="в каталоге" color="bg-primary/10 text-primary" />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent orders */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Последние заказы</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground px-5 pb-4">Нет заказов</p>
            ) : (
              <div className="divide-y divide-border">
                {recentOrders.map(o => (
                  <Link key={o.id} href={`/orders/${o.id}`}>
                    <div data-testid={`row-order-${o.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/50 cursor-pointer transition-colors">
                      <div>
                        <p className="text-sm font-medium">#{o.id} — {o.userName}</p>
                        <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("ru-RU")}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusClass[o.status] ?? ""}`}>{o.status}</span>
                        <span className="text-sm font-semibold">{formatMoney(o.total)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top products */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Популярные товары</CardTitle>
          </CardHeader>
          <CardContent>
            {(stats?.topProducts ?? []).map((p, i) => (
              <div key={p.name} className="flex items-center gap-3 mb-3 last:mb-0">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, (p.qty / (stats!.topProducts[0]?.qty || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{p.qty} кг</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
