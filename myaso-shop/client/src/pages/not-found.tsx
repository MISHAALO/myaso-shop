import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="text-6xl mb-4">🥩</div>
      <h1 className="text-xl font-bold mb-2">Страница не найдена</h1>
      <p className="text-muted-foreground text-sm mb-5">Такой страницы нет в меню</p>
      <Link href="/">
        <Button size="sm">На главную</Button>
      </Link>
    </div>
  );
}
