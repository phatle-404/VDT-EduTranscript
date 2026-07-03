"use client";

import * as React from "react";
import { Search, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AccountsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
}

export function AccountsFilterBar({
  search,
  onSearchChange,
  onAdd,
}: AccountsFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Tìm kiếm theo tên hoặc tên đăng nhập..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
        />
      </div>
      <Button
        onClick={onAdd}
        size="sm"
        className="h-9 gap-2 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-sm cursor-pointer active:scale-[0.98] transition-all"
      >
        <PlusCircle className="h-4 w-4" />
        Thêm tài khoản
      </Button>
    </div>
  );
}
