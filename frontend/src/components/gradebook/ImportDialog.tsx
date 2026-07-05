"use client";

import * as React from "react";
import { toast } from "sonner";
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
import { Upload, Loader2, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";
import { gradebookService } from "@/services/gradebook";
import { GradebookFilters } from "@/types/gradebook";
import { MAX_FILE_SIZE, ALLOWED_EXCEL_EXTENSIONS } from "@/constants/gradebook";

interface SheetInfo {
  name: string;
  rowCount: number;
}

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
  filters: GradebookFilters;
}

export function ImportDialog({
  open,
  onOpenChange,
  onImportComplete,
  filters,
}: ImportDialogProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [sheets, setSheets] = React.useState<SheetInfo[]>([]);
  const [dragCounter, setDragCounter] = React.useState(0);

  const resetState = () => {
    setSelectedFile(null);
    setSheets([]);
    setDragCounter(0);
  };

  const validateFile = (file: File): boolean => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (
      !ext ||
      !ALLOWED_EXCEL_EXTENSIONS.includes(
        ext as (typeof ALLOWED_EXCEL_EXTENSIONS)[number],
      )
    ) {
      toast.error("Vui lòng chọn file Excel hợp lệ (.xlsx hoặc .xls)");
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Dung lượng file tối đa là 2MB");
      return false;
    }
    return true;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      setSheets([]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter((prev) => prev + 1);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter((prev) => Math.max(0, prev - 1));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(0);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
        setSheets([]);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);

    const uploadToast = toast.loading("Đang đọc dữ liệu file Excel...");

    try {
      const res = await gradebookService.previewImportExcel(selectedFile);
      setSheets(res.data.sheets);
      toast.success("Đọc file Excel thành công!", { id: uploadToast });
    } catch {
      toast.error("Không thể đọc thông tin file Excel. Vui lòng thử lại.", {
        id: uploadToast,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    const importToast = toast.loading(
      "Đang nhập điểm từ file Excel vào cơ sở dữ liệu...",
    );

    try {
      const res = await gradebookService.importGradebook(selectedFile, filters);
      if (res.success) {
        toast.success("Nhập điểm thành công!", { id: importToast });
        onImportComplete();
        onOpenChange(false);
        resetState();
      } else {
        toast.error(res.message || "Nhập điểm thất bại. Vui lòng thử lại.", {
          id: importToast,
        });
      }
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      const errMsg =
        error?.response?.data?.message ||
        "Nhập điểm thất bại. Vui lòng kiểm tra lại cấu trúc file.";
      toast.error(errMsg, { id: importToast });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isUploading) return;
        onOpenChange(isOpen);
        if (!isOpen) resetState();
      }}
    >
      <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="text-base font-bold text-foreground">
            Nhập điểm từ Excel
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Tải lên file Excel (.xlsx hoặc .xls) chứa điểm môn học để nhập nhanh
            vào hệ thống.
          </DialogDescription>
        </DialogHeader>

        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200 select-none relative",
            dragCounter > 0
              ? "border-primary bg-primary/8 scale-[1.01]"
              : selectedFile
                ? "border-primary/50 bg-primary/3 scale-[1.01]"
                : "border-border bg-secondary/35 hover:border-primary/40 hover:bg-secondary/60",
            isUploading && "pointer-events-none opacity-60",
          )}
          onClick={() => !isUploading && fileInputRef.current?.click()}
        >
          {isUploading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-2">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-foreground">
                  Đang xử lý dữ liệu điểm...
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Hệ thống đang đọc dữ liệu từ file Excel
                </p>
              </div>
            </div>
          ) : (
            <>
              <div
                className={cn(
                  "rounded-full p-3 transition-colors",
                  selectedFile ? "bg-primary/15" : "bg-muted",
                )}
              >
                <Upload
                  className={cn(
                    "h-6 w-6 transition-colors",
                    selectedFile ? "text-primary" : "text-muted-foreground",
                  )}
                />
              </div>
              {selectedFile ? (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-primary truncate max-w-[280px]">
                    {selectedFile.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Loại file:{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {selectedFile.name.endsWith(".xlsx")
                        ? "Microsoft Excel (.xlsx)"
                        : "Microsoft Excel (.xls)"}
                    </span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Dung lượng:{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </span>
                  </p>
                  <p className="text-[9px] text-primary/60 font-semibold underline mt-1.5">
                    Nhấp hoặc kéo thả file khác để thay đổi
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-foreground">
                    Kéo thả file Excel vào đây
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    hoặc nhấn để duyệt file trên thiết bị
                  </p>
                </div>
              )}
              <span className="text-[9px] text-muted-foreground bg-secondary/80 px-2.5 py-1 rounded-sm border border-border/50 font-mono">
                Hỗ trợ: .xlsx, .xls (Tối đa 2MB)
              </span>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileSelect}
            disabled={isUploading}
            aria-label="Chọn file Excel điểm"
          />
        </div>

        {sheets.length > 0 && (
          <div className="space-y-2 border-t border-border/60 pt-4 mt-2">
            <p className="text-xs font-bold text-foreground">
              Các sheet trong file:
            </p>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {sheets.map((sheet) => (
                <div
                  key={sheet.name}
                  className="flex items-center justify-between rounded-sm border border-border bg-secondary/20 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-semibold text-foreground">
                      {sheet.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {sheet.rowCount} dòng
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
          <DialogClose
            render={
              <Button
                variant="outline"
                disabled={isUploading}
                className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
              >
                Hủy bỏ
              </Button>
            }
          />
          {sheets.length > 0 ? (
            <Button
              onClick={handleConfirmImport}
              disabled={isUploading}
              className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer gap-1.5 disabled:opacity-40"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang nhập...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Xác nhận nhập
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer gap-1.5 disabled:opacity-40"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang tải...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Tải file lên
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
