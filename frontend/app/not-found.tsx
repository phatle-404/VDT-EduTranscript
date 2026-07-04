import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-6">
      <Card className="max-w-md w-full rounded-sm border-border bg-card shadow-none">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="text-primary font-black text-7xl tracking-tighter leading-none">
            404
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Không tìm thấy trang
            </h2>
            <p className="text-xs text-muted-foreground">
              Trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển.
            </p>
          </div>
          <Link href="/">
            <Button className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer">
              Quay về trang chủ
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
