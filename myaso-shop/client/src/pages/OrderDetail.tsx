import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useParams, Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface OrderItem { productName: string; quantity: number; pricePerKg: number; subtotal: number; }
interface OrderDetail {
  id: number; userId: number; userName: string; status: string; total: number; createdAt: string; note?: string; items: OrderItem[];
}

const STATUSES = ["новый", "в обработке", "выполнен", "отменён"];
const statusClass: Record<string, string> = {
  "новый": "status-новый",
  "в обработке": "status-в-обработке",
  "выполнен": "status-выполнен",
  "отменён": "status-отменён",
};
const formatMoney = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const { data: order, isLoading } = useQuery<OrderDetail>({
    queryKey: ["/api/orders", id],
    queryFn: () => apiRequest("GET", `/api/orders/${id}`).then(r => r.json()),
  });

  const statusMut = useMutation({
    mutationFn: (status: string) => apiRequest("PATCH", `/api/orders/${id}/status`, { status }).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/orders", id] }); toast({ title: "Статус обновлён" }); },
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-48" /></div>;
  if (!order) return <p className="text-muted-foreground">Заказ не найден</p>;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/orders">
          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-back">
            <ArrowLeft size={16} />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">Заказ #{order.id}</h1>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusClass[order.status] ?? ""}`}>{order.status}</span>
          </div>
          <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
        </div>
        <Select value={order.status} onValueChange={statusMut.mutate}>
          <SelectTrigger data-testid="select-order-status" className="w-40 h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Клиент</CardTitle></CardHeader>
          <CardContent>
            <Link href={`/users/${order.userId}`}>
              <p data-testid="text-order-customer" className="font-semibold text-primary hover:underline cursor-pointer">{order.userName}</p>
            </Link>
            {order.note && <p className="text-sm text-muted-foreground mt-2 italic">"{order.note}"</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Итог</CardTitle></CardHeader>
          <CardContent>
            <p data-testid="text-order-total" className="text-2xl font-bold text-primary">{formatMoney(order.total)}</p>
            <p className="text-xs text-muted-foreground mt-1">{order.items.length} позиций</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Состав заказа</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-2">Товар</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-2">Кол-во</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-2">Цена/кг</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-2">Сумма</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {order.items.map((it, i) => (
                <tr key={i} data-testid={`row-item-${i}`}>
                  <td className="px-5 py-3 font-medium">{it.productName}</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">{it.quantity} кг</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">{formatMoney(it.pricePerKg)}</td>
                  <td className="px-5 py-3 text-right font-semibold">{formatMoney(it.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-muted/30">
                <td colSpan={3} className="px-5 py-3 text-sm font-semibold text-right">Итого:</td>
                <td className="px-5 py-3 text-right font-bold text-primary">{formatMoney(order.total)}</td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
