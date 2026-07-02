"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Trash2,
  UserPlus,
  ChevronDown,
  Download,
  Upload,
  FileDown,
} from "lucide-react";

interface ActionMenuBarProps {
  selectedCount: number;
  onDelete: () => void;
  onAddStudent: () => void;
  onDownloadTemplate: () => void;
  onImportExcel: () => void;
  onExportData: () => void;
}

export function ActionMenuBar({
  selectedCount,
  onDelete,
  onAddStudent,
  onDownloadTemplate,
  onImportExcel,
  onExportData,
}: ActionMenuBarProps) {
  return (
    <div className="flex justify-end items-center gap-2">
      {selectedCount > 0 && (
        <Button
          variant="destructive"
          className="h-9 rounded-sm gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm animate-fade-in-up"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
          Xóa học sinh ({selectedCount})
        </Button>
      )}

      <Button
        variant="outline"
        className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm"
        onClick={onAddStudent}
      >
        <UserPlus className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
        Thêm học sinh
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm"
            >
              <span>Tiện ích</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          }
        />
        <DropdownMenuContent
          align="end"
          className="w-56 rounded-sm border border-border bg-popover p-1 shadow-md ring-1 ring-foreground/5 outline-none"
        >
          <DropdownMenuItem
            onClick={onDownloadTemplate}
            className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Xuất mẫu import (.xlsx)
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={onImportExcel}
            className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
          >
            <Upload className="h-3.5 w-3.5 text-muted-foreground" />
            Nhập từ excel
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={onExportData}
            className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
          >
            <FileDown className="h-3.5 w-3.5 text-muted-foreground" />
            Xuất excel thông tin học sinh
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
