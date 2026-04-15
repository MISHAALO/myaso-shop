import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { Plus, Pencil, Trash2, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, Controller } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

interface Product {
  id: number; name: string; category: string; description?: string;
  pricePerKg: number; unit: string; stock: number; imageEmoji?: string; active: boolean;
}
interface ProductForm {
  name: string; category: string; description?: string;
  pricePerKg: number; unit: string; stock: number; imageEmoji?: string;
}

const CATEGORIES = ["говядина", "свинина", "птица", "баранина", "субпродукты"];
const catColors: Record<string, string> = {
  "говядина": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "свинина": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  "птица": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  "баранина": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "субпродукты": "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
};

const formatMoney = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);

export default function Products() {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const { toast } = useToast();

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    queryFn: () => apiRequest("GET", "/api/products").then(r => r.json()),
  });

  const saveMut = useMutation({
    mutationFn: (data: ProductForm & { id?: number }) => {
      if (data.id) return apiRequest("PATCH", `/api/products/${data.id}`, data).then(r => r.json());
      return apiRequest("POST", "/api/products", data).then(r => r.json());
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/products"] }); setOpen(false); toast({ title: editing ? "Обновлено" : "Товар добавлен" }); },
    onError: () => toast({ title: "Ошибка", variant: "destructive" }),
  });

  const toggleMut = useMutation({
    mutationFn: (p: Product) => apiRequest("PATCH", `/api/products/${p.id}`, { active: !p.active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/products"] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/products/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/products"] }); toast({ title: "Удалено" }); },
  });

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<ProductForm>();

  const openCreate = () => { setEditing(null); reset({ unit: "кг", imageEmoji: "🥩" }); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    reset({ name: p.name, category: p.category, description: p.description, pricePerKg: p.pricePerKg, unit: p.unit, stock: p.stock, imageEmoji: p.imageEmoji });
    setOpen(true);
  };
  const onSubmit = (d: ProductForm) => saveMut.mutate({ ...d, id: editing?.id });

  const filtered = products.filter(p =>
    (catFilter === "all" || p.category === catFilter) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Товары</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{products.length} позиций в каталоге</p>
        </div>
        <Button data-testid="button-add-product" size="sm" onClick={openCreate}>
          <Plus size={15} className="mr-1.5" /> Добавить
        </Button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input data-testid="input-search-products" placeholder="Поиск товара..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger data-testid="select-category-filter" className="w-40">
            <SelectValue placeholder="Все категории" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все категории</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {filtered.map(p => (
            <Card key={p.id} data-testid={`card-product-${p.id}`} className={`transition-opacity ${!p.active ? "opacity-50" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="text-3xl">{p.imageEmoji}</div>
                  <div className="flex items-center gap-1">
                    <button data-testid={`button-toggle-product-${p.id}`} onClick={() => toggleMut.mutate(p)} className="text-muted-foreground hover:text-primary transition-colors p-1 rounded">
                      {p.active ? <ToggleRight size={18} className="text-primary" /> : <ToggleLeft size={18} />}
                    </button>
                    <Button data-testid={`button-edit-product-${p.id}`} variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}>
                      <Pencil size={13} />
                    </Button>
                    <Button data-testid={`button-delete-product-${p.id}`} variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMut.mutate(p.id)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
                <p className="font-semibold text-sm leading-tight">{p.name}</p>
                {p.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.description}</p>}
                <div className="flex items-center justify-between mt-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${catColors[p.category] ?? ""}`}>{p.category}</span>
                  <span className="font-bold text-primary text-sm">{formatMoney(p.pricePerKg)}/{p.unit}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">В наличии: {p.stock} {p.unit}</p>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && <p className="col-span-3 text-center text-sm text-muted-foreground py-10">Ничего не найдено</p>}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? "Редактировать товар" : "Новый товар"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Название *</label>
                <Input data-testid="input-product-name" {...register("name", { required: true })} />
                {errors.name && <p className="text-xs text-destructive mt-1">Обязательное поле</p>}
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Категория *</label>
                <Controller name="category" control={control} rules={{ required: true }} render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-product-category"><SelectValue placeholder="Выбрать" /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                )} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Эмодзи</label>
                <Input data-testid="input-product-emoji" {...register("imageEmoji")} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Цена за кг ₽ *</label>
                <Input data-testid="input-product-price" type="number" {...register("pricePerKg", { required: true, valueAsNumber: true })} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">В наличии</label>
                <Input data-testid="input-product-stock" type="number" step="0.1" {...register("stock", { valueAsNumber: true })} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Описание</label>
                <Input data-testid="input-product-description" {...register("description")} />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
              <Button data-testid="button-save-product" type="submit" disabled={saveMut.isPending}>
                {saveMut.isPending ? "Сохранение..." : "Сохранить"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
