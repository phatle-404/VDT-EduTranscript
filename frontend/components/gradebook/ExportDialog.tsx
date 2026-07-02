"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Download, Loader2 } from "lucide-react";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectName: string;
  className: string;
  semesterName: string;
  onExport: (scope: "class" | "all") => void;
}

export function ExportDialog({
  open,
  onOpenChange,
  subjectName,
  className,
  semesterName,
  onExport,
}: ExportDialogProps) {
  const [exportScope, setExportScope] = React.useState<"class" | "all">(
    "class",
  );
  const [isExporting, setIsExporting] = React.useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await onExport(exportScope);
    } finally {
      setIsExporting(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="text-base font-bold text-foreground">
            Xuất điểm Excel
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Chọn phạm vi dữ liệu điểm môn{" "}
            <span className="font-bold text-foreground">{subjectName}</span> cần
            xuất.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="rounded-sm bg-muted/50 border border-border p-3 text-xs text-muted-foreground">
            <p>
              Môn:{" "}
              <span className="font-bold text-foreground">{subjectName}</span>
            </p>
            <p>
              Lớp:{" "}
              <span className="font-bold text-foreground">{className}</span>
            </p>
            <p>
              Học kỳ:{" "}
              <span className="font-bold text-foreground">{semesterName}</span>
            </p>
          </div>

          <RadioGroup
            value={exportScope}
            onValueChange={(val) => setExportScope(val as "class" | "all")}
            className="space-y-3"
          >
            <div className="flex items-start gap-3 rounded-sm border border-border p-3 hover:bg-secondary/50 transition-colors cursor-pointer">
              <RadioGroupItem
                value="class"
                id="export-class"
                className="mt-0.5"
              />
              <label htmlFor="export-class" className="cursor-pointer">
                <p className="text-xs font-bold text-foreground">
                  Điểm môn {subjectName} của lớp {className}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Xuất danh sách điểm của lớp đang chọn
                </p>
              </label>
            </div>

            <div className="flex items-start gap-3 rounded-sm border border-border p-3 hover:bg-secondary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="all" id="export-all" className="mt-0.5" />
              <label htmlFor="export-all" className="cursor-pointer">
                <p className="text-xs font-bold text-foreground">
                  Điểm môn {subjectName} của tất cả các lớp
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Xuất điểm của tất cả các lớp trong học kỳ này
                </p>
              </label>
            </div>
          </RadioGroup>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
          <DialogClose
            render={
              <Button
                variant="outline"
                disabled={isExporting}
                className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
              >
                Hủy bỏ
              </Button>
            }
          />
          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer gap-1.5 disabled:opacity-40"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang xuất...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Xuất Excel
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
