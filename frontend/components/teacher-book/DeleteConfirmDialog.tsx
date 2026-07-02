"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  count,
  onConfirm,
}: DeleteConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-destructive">
            Xác nhận xóa học sinh
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Bạn có chắc chắn muốn xóa{" "}
            <span className="font-bold text-foreground font-mono">{count}</span>{" "}
            học sinh đã chọn khỏi danh sách lớp chủ nhiệm này không? Hành động
            này không thể hoàn tác.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <DialogClose
            render={
              <Button
                variant="outline"
                className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
              >
                Hủy bỏ
              </Button>
            }
          />
          <Button
            variant="destructive"
            onClick={onConfirm}
            className="rounded-sm text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/95 active:scale-[0.98] transition-all cursor-pointer"
          >
            Xác nhận xóa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
