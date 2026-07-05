"use client";

import * as React from "react";
import { Search, PlusCircle, CalendarIcon, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface AccountsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
  startDate: Date | undefined;
  endDate: Date | undefined;
  onStartDateChange: (date: Date | undefined) => void;
  onEndDateChange: (date: Date | undefined) => void;
}

export function AccountsFilterBar({
  search,
  onSearchChange,
  onAdd,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: AccountsFilterBarProps) {
  const [startOpen, setStartOpen] = React.useState(false);
  const [endOpen, setEndOpen] = React.useState(false);

  const hasFilters = !!startDate || !!endDate;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-1 flex-wrap items-end gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm theo tên hoặc tên đăng nhập..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
              Từ ngày
            </label>
            <Popover open={startOpen} onOpenChange={setStartOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 w-[150px] justify-start text-left text-xs font-medium border-border hover:bg-secondary rounded-sm cursor-pointer",
                      !startDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {startDate ? (
                      format(startDate, "dd/MM/yyyy", { locale: vi })
                    ) : (
                      <span>Chọn ngày</span>
                    )}
                  </Button>
                }
              />
              <PopoverContent
                className="w-auto p-0 border border-border shadow-md rounded-sm z-50 bg-popover"
                align="start"
              >
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(date) => {
                    onStartDateChange(date);
                    setStartOpen(false);
                  }}
                  disabled={(date) => endDate ? date > endDate : false}
                  captionLayout="dropdown"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
              Đến ngày
            </label>
            <Popover open={endOpen} onOpenChange={setEndOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 w-[150px] justify-start text-left text-xs font-medium border-border hover:bg-secondary rounded-sm cursor-pointer",
                      !endDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {endDate ? (
                      format(endDate, "dd/MM/yyyy", { locale: vi })
                    ) : (
                      <span>Chọn ngày</span>
                    )}
                  </Button>
                }
              />
              <PopoverContent
                className="w-auto p-0 border border-border shadow-md rounded-sm z-50 bg-popover"
                align="start"
              >
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={(date) => {
                    onEndDateChange(date);
                    setEndOpen(false);
                  }}
                  disabled={(date) => startDate ? date < startDate : false}
                  captionLayout="dropdown"
                />
              </PopoverContent>
            </Popover>
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onStartDateChange(undefined);
                onEndDateChange(undefined);
              }}
              className="h-9 gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-sm cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Xoá lọc
            </Button>
          )}
        </div>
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
