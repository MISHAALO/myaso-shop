import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { Link } from "wouter";
import { Search, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm, Controller } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

interface Order { id: number; userId: number; userName: string; status: string; total: number; createdAt: string; note?: string; }
interface User { id: number; name: string; }
interface Product { id: number; name: string; pricePerKg: number; unit: string; imageEmoji?: string; }

const STATUSES = ["новый", "в обработке", "выполнен", "отменён"];
const statusClass: Record<string, string> = {
  "новый": "status-новый",
  "в обработке": "status-в-обработке",
  "выполнен": "status-выполнен",
  "отменён": "status-отменён",
};
const formatMoney = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);

interface NewOrderForm { userId: number; note?: string; }

export default function Orders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ productId: number; quantity: number; pricePerKg: number }[]>([]);
  const { toast } = useToast();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
    queryFn: () => apiRequest("GET", "/api/orders").then(r => r.json()),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    queryFn: () => apiRequest("GET", "/api/users").then(r => r.json()),
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    queryFn: () => apiRequest("GET", "/api/products").then(r => r.json()),
  });

  const createMut = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/orders", data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/orders"] }); setOpen(false); toast({ title: "Заказ создан" }); },
    onError: () => toast({ title: "Ошибка", variant: "destructive" }),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/orders/${id}/status`, { status }).then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/orders"] }),
  });

  const { register, handleSubmit, reset, control } = useForm<NewOrderForm>();

  const addItem = () => setItems(prev => [...prev, { productId: products[0]?.id ?? 1, quantity: 1, pricePerKg: products[0]?.pricePerKg ?? 0 }]);
  const removeItem = (i: number) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: string, val: any) =>
    setItems(prev => prev.map((it, idx) => idx === i ? { ...it, [field]: val } : it));

  const total = items.reduce((s, it) => s + it.quantity * it.pricePerKg, 0);

  const onSubmit = (d: NewOrderForm) => {
    if (items.length === 0) { toast({ title: "Добавьте хотя бы один товар", variant: "destructive" }); return; }
    const orderItems = items.map(it => ({ ...it, subtotal: it.quantity * it.pricePerKg }));
    createMut.mutate({ ...d, userId: Number(d.userId), total, items: orderItems });
  };

  const filtered = orders.filter(o =>
    (statusFilter === "all" || o.status === statusFilter) &&
    (o.userName?.toLowerCase().includes(search.toLowerCase()) || String(o.id).includes(search))
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Заказы</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} заказов</p>
        </div>
        <Button data-testid="button-add-order" size="sm" onClick={() => { reset(); setItems([]); setOpen(true); }}>
          <Plus size={15} className="mr-1.5" /> Новый заказ
        </Button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input data-testid="input-search-orders" placeholder="Поиск по клиенту или №..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger data-testid="select-status-filter" className="w-44">
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(o => (
            <Card key={o.id} data-testid={`card-order-${o.id}`} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                  #{o.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{o.userName || "—"}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusClass[o.status] ?? ""}`}>{o.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Select
                    value={o.status}
                    onValueChange={val => statusMut.mutate({ id: o.id, status: val })}
                  >
                    <SelectTrigger data-testid={`select-status-${o.id}`} className="h-7 text-xs w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <span className="text-sm font-bold w-24 text-right">{formatMoney(o.total)}</span>
                  <Link href={`/orders/${o.id}`}>
                    <Button data-testid={`button-view-order-${o.id}`} variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronRight size={15} />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-10">Заказов не найдено</p>}
        </div>
      )}

      {/* New order dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Новый заказ</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div>
              <label className="text-xs font-medium mb-1 block">Клиент *</label>
              <Controller name="userId" control={control} rules={{ required: true }} render={({ field }) => (
                <Select value={String(field.value)} onValueChange={v => field.onChange(Number(v))}>
                  <SelectTrigger data-testid="select-order-user"><SelectValue placeholder="Выбрать клиента" /></SelectTrigger>
                  <SelectContent>{users.filter(u => (u as any).role !== "admin").map(u => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
              )} />
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Примечание</label>
              <Input data-testid="input-order-note" {...register("note")} placeholder="Доставка к 18:00, без свинины..." />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium">Позиции</label>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={addItem}>+ добавить</Button>
              </div>
              {items.map((it, i) => {
                const prod = products.find(p => p.id === it.productId);
                return (
                  <div key={i} className="flex items-center gap-2 mb-2">
                    <Select value={String(it.productId)} onValueChange={v => {
                      const p = products.find(pr => pr.id === Number(v));
                      updateItem(i, "productId", Number(v));
                      if (p) updateItem(i, "pricePerKg", p.pricePerKg);
                    }}>
                      <SelectTrigger data-testid={`select-item-product-${i}`} className="flex-1 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>{products.map(p => <SelectItem key={p.id} value={String(p.id)} className="text-xs">{p.imageEmoji} {p.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input
                      data-testid={`input-item-qty-${i}`}
                      type="number" step="0.1" min="0.1" className="w-20 h-8 text-xs"
                      value={it.quantity}
                      onChange={e => updateItem(i, "quantity", Number(e.target.value))}
                    />
                    <span className="text-xs text-muted-foreground w-16 text-right">{formatMoney(it.quantity * it.pricePerKg)}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => removeItem(i)}>×</Button>
                  </div>
                );
              })}
              {items.length > 0 && (
                <div className="text-right text-sm font-bold mt-2">Итого: {formatMoney(total)}</div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
              <Button data-testid="button-save-order" type="submit" disabled={createMut.isPending}>
                {createMut.isPending ? "Создание..." : "Создать заказ"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
