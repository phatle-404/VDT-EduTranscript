"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-6">
      <Card className="max-w-md w-full rounded-sm border-destructive/20 bg-card shadow-none">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-4 bg-destructive/10 text-destructive rounded-full">
            <AlertCircle className="h-10 w-10" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Đã xảy ra lỗi
            </h2>
            <p className="text-xs text-muted-foreground">
              Hệ thống đang gặp sự cố. Vui lòng thử lại sau.
            </p>
          </div>
          <Button
            onClick={reset}
            className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer"
          >
            Thử lại
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
