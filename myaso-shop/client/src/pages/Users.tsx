import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search, Trash2, ChevronRight, Phone, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number; name: string; email: string; phone?: string; address?: string; role: string; createdAt: string;
}

interface UserForm { name: string; email: string; phone?: string; address?: string; }

export default function Users() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    queryFn: () => apiRequest("GET", "/api/users").then(r => r.json()),
  });

  const createMut = useMutation({
    mutationFn: (data: UserForm) => apiRequest("POST", "/api/users", data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/users"] }); setOpen(false); toast({ title: "Клиент добавлен" }); },
    onError: () => toast({ title: "Ошибка", variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/users"] }); toast({ title: "Удалено" }); },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UserForm>();
  const onSubmit = (d: UserForm) => createMut.mutate(d);

  const filtered = users.filter(u =>
    u.role === "customer" && (
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Клиенты</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{filtered.length} записей</p>
        </div>
        <Button data-testid="button-add-user" size="sm" onClick={() => { reset(); setOpen(true); }}>
          <Plus size={15} className="mr-1.5" /> Добавить
        </Button>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input data-testid="input-search-users" placeholder="Поиск по имени или email..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(u => (
            <Card key={u.id} data-testid={`card-user-${u.id}`} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                  {u.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{u.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    {u.phone && <span className="flex items-center gap-1"><Phone size={10} />{u.phone}</span>}
                    {u.address && <span className="flex items-center gap-1 truncate"><MapPin size={10} />{u.address}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground hidden md:block">{new Date(u.createdAt).toLocaleDateString("ru-RU")}</span>
                  <Link href={`/users/${u.id}`}>
                    <Button data-testid={`button-view-user-${u.id}`} variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronRight size={15} />
                    </Button>
                  </Link>
                  <Button
                    data-testid={`button-delete-user-${u.id}`}
                    variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => deleteMut.mutate(u.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-10">Ничего не найдено</p>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Новый клиент</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Имя *</label>
              <Input data-testid="input-user-name" {...register("name", { required: true })} placeholder="Иван Иванов" />
              {errors.name && <p className="text-xs text-destructive mt-1">Обязательное поле</p>}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Email *</label>
              <Input data-testid="input-user-email" type="email" {...register("email", { required: true })} placeholder="ivan@mail.ru" />
              {errors.email && <p className="text-xs text-destructive mt-1">Обязательное поле</p>}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Телефон</label>
              <Input data-testid="input-user-phone" {...register("phone")} placeholder="+7 900 000-00-00" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Адрес</label>
              <Input data-testid="input-user-address" {...register("address")} placeholder="ул. Мясная, д. 1" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
              <Button data-testid="button-save-user" type="submit" disabled={createMut.isPending}>
                {createMut.isPending ? "Сохранение..." : "Сохранить"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
