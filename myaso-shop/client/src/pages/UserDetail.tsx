import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useParams, Link } from "wouter";
import { ArrowLeft, ShoppingBag, Phone, MapPin, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface User { id: number; name: string; email: string; phone?: string; address?: string; createdAt: string; }
interface OrderItem { productName: string; quantity: number; pricePerKg: number; subtotal: number; }
interface Order { id: number; status: string; total: number; createdAt: string; note?: string; items: OrderItem[]; }

const formatMoney = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);

const statusClass: Record<string, string> = {
  "новый": "status-новый",
  "в обработке": "status-в-обработке",
  "выполнен": "status-выполнен",
  "отменён": "status-отменён",
};

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: user, isLoading: uLoad } = useQuery<User>({
    queryKey: ["/api/users", id],
    queryFn: () => apiRequest("GET", `/api/users/${id}`).then(r => r.json()),
  });

  const { data: orders = [], isLoading: oLoad } = useQuery<Order[]>({
    queryKey: ["/api/users", id, "orders"],
    queryFn: () => apiRequest("GET", `/api/users/${id}/orders`).then(r => r.json()),
  });

  const totalSpent = orders.filter(o => o.status === "выполнен").reduce((s, o) => s + o.total, 0);

  if (uLoad) return <div className="space-y-4"><Skeleton className="h-32 rounded-xl" /><Skeleton className="h-48 rounded-xl" /></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/users">
          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-back">
            <ArrowLeft size={16} />
          </Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{user?.name}</h1>
          <p className="text-sm text-muted-foreground">Клиент #{id}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail size={14} /> {user?.email}
            </div>
            {user?.phone && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone size={14} /> {user.phone}
              </div>
            )}
            {user?.address && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin size={14} /> {user.address}
              </div>
            )}
            <p className="text-xs text-muted-foreground pt-1">
              Клиент с {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("ru-RU") : "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <ShoppingBag size={20} className="text-primary mb-1" />
            <p className="text-2xl font-bold">{orders.length}</p>
            <p className="text-xs text-muted-foreground">всего заказов</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <p className="text-xs text-muted-foreground mb-1">Потрачено (выполнено)</p>
            <p className="text-2xl font-bold text-primary">{formatMoney(totalSpent)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">История покупок</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {oLoad ? (
            <div className="p-4 space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : orders.length === 0 ? (
            <p className="text-sm text-muted-foreground p-5">Покупок нет</p>
          ) : (
            <div className="divide-y divide-border">
              {orders.map(o => (
                <div key={o.id} data-testid={`card-order-${o.id}`} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Link href={`/orders/${o.id}`}>
                        <span className="text-sm font-semibold text-primary cursor-pointer hover:underline">Заказ #{o.id}</span>
                      </Link>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusClass[o.status] ?? ""}`}>{o.status}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("ru-RU")}</span>
                      <span className="text-sm font-bold">{formatMoney(o.total)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {o.items.map((it, idx) => (
                      <span key={idx} className="text-xs bg-muted px-2 py-0.5 rounded-md text-muted-foreground">
                        {it.productName} × {it.quantity} кг
                      </span>
                    ))}
                  </div>
                  {o.note && <p className="text-xs text-muted-foreground mt-1.5 italic">"{o.note}"</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
