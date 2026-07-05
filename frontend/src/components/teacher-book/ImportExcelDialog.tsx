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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Upload, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImportResultResponse } from "@/types";
import { homeroomClassService } from "@/services/homeroom-class";

interface ImportExcelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

export function ImportExcelDialog({
  open,
  onOpenChange,
  onImportComplete,
}: ImportExcelDialogProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [importResult, setImportResult] =
    React.useState<ImportResultResponse | null>(null);
  const [importMode, setImportMode] = React.useState<"CREATE" | "UPDATE">(
    "CREATE",
  );
  const [dragCounter, setDragCounter] = React.useState(0);

  const resetState = () => {
    setSelectedFile(null);
    setImportResult(null);
    setDragCounter(0);
    setImportMode("CREATE");
  };

  const validateFile = (file: File): boolean => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "xlsx" && ext !== "xls") {
      toast.error("Vui lòng chọn file Excel hợp lệ (.xlsx hoặc .xls)");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Dung lượng file tối đa là 2MB");
      return false;
    }
    return true;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      setImportResult(null);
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
        setImportResult(null);
      }
    }
  };

  const handleImportExcel = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setImportResult(null);

    const importToastId = toast.loading(
      "Đang tải file lên và nhập danh sách học sinh...",
    );

    try {
      const result = await homeroomClassService.importFile(
        selectedFile,
        importMode,
      );
      setImportResult(result);

      if (result.failed_rows.length > 0) {
        toast.warning(
          `Nhập danh sách hoàn tất: ${result.success_count} thành công, ${result.failed_rows.length} dòng lỗi.`,
          { id: importToastId, duration: 6000 },
        );
        onImportComplete();
      } else {
        toast.success(
          `Nhập danh sách học sinh thành công! (${result.success_count} học sinh)`,
          { id: importToastId },
        );
        onOpenChange(false);
        resetState();
        onImportComplete();
      }
    } catch (err: unknown) {
      console.error("Import error:", err);
      const errorWithResponse = err as {
        response?: { data?: { message?: string } };
      };
      const msg =
        errorWithResponse.response?.data?.message ||
        "Nhập file Excel thất bại. Vui lòng kiểm tra lại cấu trúc file.";
      toast.error(msg, { id: importToastId });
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
            Import danh sách từ Excel
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Tải lên bảng dữ liệu dạng file Excel (.xlsx hoặc .xls) để thêm nhanh
            danh sách học sinh vào lớp chủ nhiệm hiện tại.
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
                  Đang xử lý dữ liệu học sinh...
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Hệ thống đang ghi nhận thông tin học sinh vào lớp chủ nhiệm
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
          />
        </div>

        <div className="space-y-4 border-t border-border/60 pt-4 mt-2">
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground">
              Chế độ nhập dữ liệu
            </label>
            <RadioGroup
              value={importMode}
              onValueChange={(val) => setImportMode(val as "CREATE" | "UPDATE")}
              className="flex gap-4"
              disabled={isUploading}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="CREATE" id="mode-create" />
                <label
                  htmlFor="mode-create"
                  className="text-xs font-semibold text-foreground/80 cursor-pointer select-none"
                >
                  Thêm học sinh mới
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="UPDATE" id="mode-update" />
                <label
                  htmlFor="mode-update"
                  className="text-xs font-semibold text-foreground/80 cursor-pointer select-none"
                >
                  Cập nhật danh sách
                </label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2.5">
            <div className="rounded-sm bg-blue-500/5 border border-blue-500/20 p-3 text-xs leading-relaxed text-blue-800 dark:text-blue-400">
              <span className="font-bold text-blue-900 dark:text-blue-300">
                Lưu ý:
              </span>{" "}
              Thầy cô vui lòng sử dụng đúng mẫu file template Excel (.xlsx) được
              xuất từ hệ thống để đảm bảo cấu trúc dữ liệu chính xác.
            </div>

            {importMode === "CREATE" ? (
              <div className="rounded-sm bg-emerald-500/5 border border-emerald-500/20 p-3 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-400">
                <span className="font-bold text-emerald-900 dark:text-emerald-300">
                  Chế độ Thêm mới:
                </span>{" "}
                Hệ thống sẽ tự động bỏ qua cột{" "}
                <code className="bg-emerald-500/10 px-1 py-0.5 rounded font-mono">
                  Mã học sinh
                </code>{" "}
                trong file Excel và tự động tạo mã học sinh mới. Hệ thống sẽ
                kiểm tra trùng lặp dựa trên Họ tên, Ngày sinh và số CCCD (nếu
                có).
              </div>
            ) : (
              <div className="rounded-sm bg-amber-500/5 border border-amber-500/20 p-3 text-[11px] leading-relaxed text-amber-800 dark:text-amber-400">
                <span className="font-bold text-amber-900 dark:text-amber-300">
                  Chế độ Cập nhật:
                </span>{" "}
                Cột{" "}
                <code className="bg-amber-500/10 px-1 py-0.5 rounded font-mono">
                  Mã học sinh
                </code>{" "}
                trong file Excel là{" "}
                <span className="font-bold text-destructive">BẮT BUỘC</span>. Hệ
                thống sẽ dựa vào mã này để cập nhật thông tin học sinh hiện có
                trong lớp.
              </div>
            )}
          </div>
        </div>

        {importResult && (
          <div className="space-y-3 mt-1.5">
            <div
              className={cn(
                "rounded-sm p-3 border text-xs flex flex-col gap-1",
                importResult.failed_rows.length > 0
                  ? "bg-amber-500/5 border-amber-500/20 text-amber-800 dark:text-amber-400"
                  : "bg-emerald-500/5 border-emerald-500/20 text-emerald-800 dark:text-emerald-400",
              )}
            >
              <p className="font-bold">Kết quả Import file Excel:</p>
              <p className="font-medium text-[11px] text-foreground/80 mt-0.5">
                - Số dòng hợp lệ được thêm:{" "}
                <span className="font-bold text-primary font-mono">
                  {importResult.success_count}
                </span>{" "}
                / {importResult.total_rows} dòng.
              </p>
              {importResult.failed_rows.length > 0 && (
                <p className="font-medium text-[11px] text-destructive/95">
                  - Số dòng không hợp lệ:{" "}
                  <span className="font-bold font-mono">
                    {importResult.failed_rows.length}
                  </span>{" "}
                  dòng.
                </p>
              )}
            </div>

            {importResult.failed_rows.length > 0 && (
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-foreground">
                    Danh sách các dòng bị lỗi chi tiết:
                  </span>
                  <span className="text-destructive font-mono text-[11px]">
                    {importResult.failed_rows.length} dòng lỗi
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto border border-border rounded-sm bg-secondary/10 p-2 space-y-2">
                  {importResult.failed_rows.map((rowItem, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] leading-relaxed border-b border-border/60 pb-1.5 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-destructive">
                        <span className="font-mono bg-destructive/10 px-1 py-0.5 rounded-[3px] text-[10px]">
                          Dòng {rowItem.row}
                        </span>
                        {rowItem.full_name && (
                          <span className="text-foreground/80 font-semibold">
                            {rowItem.full_name}
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground font-medium mt-1 pl-1 leading-normal">
                        {rowItem.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                {importResult && importResult.failed_rows.length > 0
                  ? "Đóng lại"
                  : "Hủy bỏ"}
              </Button>
            }
          />
          <Button
            disabled={!selectedFile || isUploading}
            onClick={handleImportExcel}
            className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" />
                Tiến hành Nhập
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
