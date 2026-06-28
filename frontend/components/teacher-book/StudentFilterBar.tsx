"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import { Ethnicity, getEthnicityLabel } from "@/enums/ethnicity";

interface FilteredEthnicity {
  value: string;
  label: string;
}

interface StudentFilterBarProps {
  fullNameQuery: string;
  studentCodeQuery: string;
  genderFilter: string;
  ethnicityFilter: string;
  ethnicitySearch: string;
  filteredEthnicities: FilteredEthnicity[];
  onFullNameChange: (value: string) => void;
  onStudentCodeChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onEthnicityChange: (value: string) => void;
  onEthnicitySearchChange: (value: string) => void;
}

export function StudentFilterBar({
  fullNameQuery,
  studentCodeQuery,
  genderFilter,
  ethnicityFilter,
  ethnicitySearch,
  filteredEthnicities,
  onFullNameChange,
  onStudentCodeChange,
  onGenderChange,
  onEthnicityChange,
  onEthnicitySearchChange,
}: StudentFilterBarProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-4 flex-wrap">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          id="student-name-search"
          placeholder="Tìm theo họ và tên..."
          value={fullNameQuery}
          onChange={(e) => onFullNameChange(e.target.value)}
          className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
        />
      </div>

      <div className="relative flex-1 min-w-[150px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          id="student-code-search"
          placeholder="Tìm theo mã học sinh..."
          value={studentCodeQuery}
          onChange={(e) => onStudentCodeChange(e.target.value)}
          className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[10px] text-muted-foreground font-semibold whitespace-nowrap">
          Dân tộc:
        </span>
        <Combobox
          value={ethnicityFilter}
          onValueChange={(val) => {
            const selectedVal = val || "ALL";
            onEthnicityChange(selectedVal);
            onEthnicitySearchChange(
              selectedVal === "ALL"
                ? "Tất cả"
                : getEthnicityLabel(selectedVal as Ethnicity),
            );
          }}
        >
          <ComboboxInput
            placeholder="Chọn dân tộc..."
            value={ethnicitySearch}
            onChange={(e) => onEthnicitySearchChange(e.target.value)}
            showClear={true}
            className="w-40 rounded-sm border-border bg-background hover:bg-secondary h-9 text-xs focus-within:ring-1 focus-within:ring-ring font-medium"
          />
          <ComboboxContent className="w-40 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
            <ComboboxList>
              <ComboboxItem
                value="ALL"
                className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm"
              >
                Tất cả
              </ComboboxItem>
              {filteredEthnicities.map((eth) => (
                <ComboboxItem
                  key={eth.value}
                  value={eth.value}
                  className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm"
                >
                  {eth.label}
                </ComboboxItem>
              ))}
              {filteredEthnicities.length === 0 && (
                <ComboboxEmpty className="p-2 text-center text-xs text-muted-foreground">
                  Không tìm thấy
                </ComboboxEmpty>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      <div className="flex items-center gap-3 bg-secondary/10 px-3 py-1 rounded-sm border border-border/50 h-9">
        <span className="text-[10px] text-muted-foreground font-semibold whitespace-nowrap">
          Giới tính:
        </span>
        <RadioGroup
          value={genderFilter}
          onValueChange={onGenderChange}
          className="flex items-center gap-4"
        >
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="ALL" id="gender-all" />
            <label
              htmlFor="gender-all"
              className="text-xs font-semibold cursor-pointer select-none"
            >
              Tất cả
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="MALE" id="gender-male" />
            <label
              htmlFor="gender-male"
              className="text-xs font-semibold cursor-pointer select-none"
            >
              Nam
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="FEMALE" id="gender-female" />
            <label
              htmlFor="gender-female"
              className="text-xs font-semibold cursor-pointer select-none"
            >
              Nữ
            </label>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}
