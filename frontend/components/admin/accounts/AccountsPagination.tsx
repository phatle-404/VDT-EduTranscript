"use client";

import * as React from "react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface AccountsPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

export function AccountsPagination({
  page,
  totalPages,
  total,
  size,
  onPageChange,
  onSizeChange,
}: AccountsPaginationProps) {
  const startIdx = total === 0 ? 0 : (page - 1) * size + 1;
  const endIdx = Math.min(page * size, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 border border-t-0 border-border bg-card rounded-b-md flex-wrap gap-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <span>
          Hiển thị{" "}
          <span className="font-semibold text-foreground font-mono">
            {startIdx}
          </span>
          {" – "}
          <span className="font-semibold text-foreground font-mono">
            {endIdx}
          </span>
          {" / "}
          <span className="font-semibold text-foreground font-mono">
            {total}
          </span>
          {" tài khoản"}
        </span>
        <Select
          value={String(size)}
          onValueChange={(val) => {
            if (val) {
              onSizeChange(Number(val));
            }
          }}
        >
          <SelectTrigger
            className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer"
            aria-label="Kích thước trang"
          >
            <SelectValue>{size}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[5, 10, 20, 50].map((n) => (
              <SelectItem key={n} value={String(n)} className="text-xs">
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span>dòng / trang</span>
      </div>

      {totalPages > 1 && (
        <Pagination className="w-auto mx-0 justify-end">
          <PaginationContent className="gap-1">
            <PaginationItem>
              <PaginationPrevious
                text="Trước"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page > 1) onPageChange(page - 1);
                }}
                className={cn(
                  "rounded-sm text-[11px] font-semibold px-2 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                  page === 1 ? "pointer-events-none opacity-40" : "",
                )}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }).map((_, i) => {
              const p = i + 1;
              return (
                <PaginationItem key={p}>
                  <PaginationLink
                    href="#"
                    isActive={p === page}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(p);
                    }}
                    className={cn(
                      "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                      p === page
                        ? "bg-primary text-primary-foreground border-primary font-bold hover:bg-primary/90 hover:text-primary-foreground"
                        : "border-border bg-card hover:bg-secondary text-foreground",
                    )}
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              );
            })}

            <PaginationItem>
              <PaginationNext
                text="Sau"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page < totalPages) onPageChange(page + 1);
                }}
                className={cn(
                  "rounded-sm text-[11px] font-semibold px-2 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                  page === totalPages ? "pointer-events-none opacity-40" : "",
                )}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
