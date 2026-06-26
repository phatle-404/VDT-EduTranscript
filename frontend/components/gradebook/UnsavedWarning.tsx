"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface UnsavedWarningProps {
  isDirty: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function UnsavedWarning({ isDirty, onConfirm, onCancel }: UnsavedWarningProps) {
  const [showDialog, setShowDialog] = React.useState(false);

  React.useEffect(() => {
    if (!isDirty) return;

    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  React.useEffect(() => {
    const handleRouteChange = () => {
      if (isDirty) {
        setShowDialog(true);
      }
    };

    window.addEventListener("popstate", handleRouteChange);
    return () => window.removeEventListener("popstate", handleRouteChange);
  }, [isDirty]);

  const handleConfirm = () => {
    setShowDialog(false);
    onConfirm();
  };

  const handleCancel = () => {
    setShowDialog(false);
    onCancel();
  };

  return (
    <Dialog open={showDialog} onOpenChange={setShowDialog}>
      <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-amber-600 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Cảnh báo thay đổi chưa lưu
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Bạn có thay đổi chưa lưu trong bảng điểm. Nếu rời đi bây giờ, các thay đổi này sẽ bị mất.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
          >
            Ở lại & Lưu
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            className="rounded-sm text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/95 active:scale-[0.98] transition-all cursor-pointer"
          >
            Rời đi không lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
