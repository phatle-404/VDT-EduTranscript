"use client";

import * as React from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Upload,
  Search,
  SortAsc,
  SortDesc,
  ArrowUpDown,
  Eye,
  Users,
  Trash2,
  ChevronDown,
  Download,
  FileDown,
  UserPlus,
} from "lucide-react";
import { Gender, getGenderLabel, getAllGenders } from "@/enums/gender";
import { StudentStatus, getStudentStatusBadge, getAllStudentStatuses } from "@/enums/student-status";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
type SortField = "code" | "name";
type SortDir = "asc" | "desc";

interface MockStudent {
  id: number;
  student_code: string;
  full_name: string;
  gender: Gender;
  ethnicity: string;
  status: StudentStatus;
  parent_name: string;
  parent_phone: string;
  image_url: string | null;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_STUDENTS: MockStudent[] = [
  { id: 1,  student_code: "HS-2026-001", full_name: "Nguyễn Văn Hoàng",  gender: Gender.MALE,   ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Nguyễn Văn Bình", parent_phone: "0901234567", image_url: null },
  { id: 2,  student_code: "HS-2026-002", full_name: "Trần Thị Lan",      gender: Gender.FEMALE, ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Trần Văn Cường",  parent_phone: "0912345678", image_url: null },
  { id: 3,  student_code: "HS-2026-003", full_name: "Lê Hoàng Nam",      gender: Gender.MALE,   ethnicity: "Tày",   status: StudentStatus.ACTIVE,          parent_name: "Lê Thị Hoa",      parent_phone: "0923456789", image_url: null },
  { id: 4,  student_code: "HS-2026-004", full_name: "Phạm Thảo Vy",      gender: Gender.FEMALE, ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Phạm Minh Đức",   parent_phone: "0934567890", image_url: null },
  { id: 5,  student_code: "HS-2026-005", full_name: "Đỗ Minh Tuấn",      gender: Gender.MALE,   ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Đỗ Thị Mai",      parent_phone: "0945678901", image_url: null },
  { id: 6,  student_code: "HS-2026-006", full_name: "Hoàng Bảo Ngọc",    gender: Gender.FEMALE, ethnicity: "Mường", status: StudentStatus.ACTIVE,          parent_name: "Hoàng Văn Sơn",   parent_phone: "0956789012", image_url: null },
  { id: 7,  student_code: "HS-2026-007", full_name: "Vũ Thanh Long",     gender: Gender.MALE,   ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Vũ Thị Hạnh",     parent_phone: "0967890123", image_url: null },
  { id: 8,  student_code: "HS-2026-008", full_name: "Ngô Hải Yến",       gender: Gender.FEMALE, ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Ngô Văn Khoa",    parent_phone: "0978901234", image_url: null },
  { id: 9,  student_code: "HS-2026-009", full_name: "Bùi Quốc Thắng",   gender: Gender.MALE,   ethnicity: "Nùng",  status: StudentStatus.TRANSFERRED_OUT, parent_name: "Bùi Thị Loan",    parent_phone: "0989012345", image_url: null },
  { id: 10, student_code: "HS-2026-010", full_name: "Đinh Thị Thu Hà",   gender: Gender.FEMALE, ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Đinh Văn Quang",  parent_phone: "0990123456", image_url: null },
  { id: 11, student_code: "HS-2026-011", full_name: "Lý Minh Khoa",      gender: Gender.MALE,   ethnicity: "Hoa",   status: StudentStatus.ACTIVE,          parent_name: "Lý Thị Bích",     parent_phone: "0901122334", image_url: null },
  { id: 12, student_code: "HS-2026-012", full_name: "Trương Ngọc Ánh",   gender: Gender.FEMALE, ethnicity: "Kinh",  status: StudentStatus.ACTIVE,          parent_name: "Trương Văn Hùng", parent_phone: "0912233445", image_url: null },
  { id: 13, student_code: "HS-2026-013", full_name: "Phan Đức Anh",      gender: Gender.MALE,   ethnicity: "Kinh",  status: StudentStatus.DROPPED,         parent_name: "Phan Thị Liên",   parent_phone: "0923344556", image_url: null },
  { id: 14, student_code: "HS-2026-014", full_name: "Cao Thị Bích Hoa",  gender: Gender.FEMALE, ethnicity: "Thái",  status: StudentStatus.ACTIVE,          parent_name: "Cao Văn Dũng",    parent_phone: "0934455667", image_url: null },
  { id: 15, student_code: "HS-2026-015", full_name: "Mai Xuân Trường",   gender: Gender.MALE,   ethnicity: "Kinh",  status: StudentStatus.GRADUATED,       parent_name: "Mai Thị Hương",   parent_phone: "0945566778", image_url: null },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(name: string): string {
  const words = name.trim().split(" ");
  const last = words[words.length - 1] ?? "";
  const secondLast = words[words.length - 2] ?? "";
  return `${secondLast[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function TableRowSkeleton() {
  return (
    <TableRow className="border-b border-border bg-card">
      <TableCell className="text-center"><Skeleton className="h-4 w-4 mx-auto rounded-sm" /></TableCell>
      <TableCell className="text-center"><Skeleton className="h-4 w-4 mx-auto rounded-sm" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24 rounded-sm" /></TableCell>
      <TableCell className="py-2.5">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-[6px] shrink-0" />
          <div className="flex-1 max-w-[120px]">
            <Skeleton className="h-3.5 w-full rounded-sm" />
          </div>
        </div>
      </TableCell>
      <TableCell><Skeleton className="h-4 w-10 rounded-sm" /></TableCell>
      <TableCell><Skeleton className="h-4 w-12 rounded-sm" /></TableCell>
      <TableCell className="py-2.5">
        <div className="space-y-1.5 max-w-[140px]">
          <Skeleton className="h-3.5 w-full rounded-sm" />
          <Skeleton className="h-2.5 w-2/3 rounded-sm" />
        </div>
      </TableCell>
      <TableCell><Skeleton className="h-5 w-20 rounded-sm" /></TableCell>
      <TableCell className="text-center"><Skeleton className="h-7 w-7 rounded-[4px] mx-auto" /></TableCell>
    </TableRow>
  );
}

function SortIconDisplay({ field, sortField, sortDir }: { field: SortField; sortField: SortField; sortDir: SortDir }) {
  if (sortField !== field)
    return <ArrowUpDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-muted-foreground/70" />;
  return sortDir === "asc"
    ? <SortAsc className="h-3 w-3 text-primary animate-pulse" />
    : <SortDesc className="h-3 w-3 text-primary animate-pulse" />;
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ManageStudentPage() {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Học sinh động
  const [students, setStudents] = React.useState<MockStudent[]>(MOCK_STUDENTS);

  // Chọn học sinh để xoá
  const [selectedStudentIds, setSelectedStudentIds] = React.useState<number[]>([]);


  // Filter nhanh
  const [searchQuery, setSearchQuery] = React.useState("");
  const [genderFilter, setGenderFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  // Table state
  const [pageSize, setPageSize] = React.useState(10);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [sortField, setSortField] = React.useState<SortField>("name");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  // UI
  const [isLoading, setIsLoading] = React.useState(true);
  const [importOpen, setImportOpen] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  const [newStudent, setNewStudent] = React.useState({
    student_code: "",
    full_name: "",
    gender: Gender.MALE,
    ethnicity: "Kinh",
    parent_name: "",
    parent_phone: "",
  });

  // Skeleton loading ban đầu
  React.useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("asc"); }
  };

  const filteredStudents = React.useMemo(() =>
    students
      .filter((s) => statusFilter === "ALL" || s.status === statusFilter)
      .filter((s) => genderFilter === "ALL" || s.gender === genderFilter)
      .filter((s) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return s.full_name.toLowerCase().includes(q) || s.student_code.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const dir = sortDir === "asc" ? 1 : -1;
        return (sortField === "code"
          ? a.student_code.localeCompare(b.student_code)
          : a.full_name.localeCompare(b.full_name, "vi")) * dir;
      }),
    [students, searchQuery, genderFilter, statusFilter, sortField, sortDir]
  );

  // Đếm số lượng học sinh theo từng trạng thái (dựa trên bộ lọc search và gender đang hoạt động)
  const getCountForStatus = React.useCallback((statusVal: string) => {
    return students
      .filter((s) => genderFilter === "ALL" || s.gender === genderFilter)
      .filter((s) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return s.full_name.toLowerCase().includes(q) || s.student_code.toLowerCase().includes(q);
      })
      .filter((s) => statusVal === "ALL" || s.status === statusVal)
      .length;
  }, [students, genderFilter, searchQuery]);

  const totalStudents = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalStudents / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalStudents);
  const pageStudents = filteredStudents.slice(startIdx, endIdx);



  const pageRange = React.useMemo((): (number | "ellipsis")[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const delta = 1;
    const range: (number | "ellipsis")[] = [];
    const rangeStart = Math.max(2, safePage - delta);
    const rangeEnd = Math.min(totalPages - 1, safePage + delta);
    range.push(1);
    if (rangeStart > 2) range.push("ellipsis");
    for (let i = rangeStart; i <= rangeEnd; i++) range.push(i);
    if (rangeEnd < totalPages - 1) range.push("ellipsis");
    range.push(totalPages);
    return range;
  }, [safePage, totalPages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(e.target.files?.[0] ?? null);
  };

  // Logic tích hợp checkbox hàng dữ liệu
  const isAllPageSelected = pageStudents.length > 0 && pageStudents.every(s => selectedStudentIds.includes(s.id));
  
  const toggleSelectStudent = (id: number) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPage = () => {
    const pageIds = pageStudents.map(s => s.id);
    if (isAllPageSelected) {
      setSelectedStudentIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedStudentIds(prev => {
        const newSelection = [...prev];
        pageIds.forEach(id => {
          if (!newSelection.includes(id)) newSelection.push(id);
        });
        return newSelection;
      });
    }
  };

  // Handlers Tiện ích & Xoá/Thêm
  const handleExportTemplate = () => {
    toast.success("Hệ thống đang xuất file mẫu import học sinh (.xlsx)...");
  };

  const handleExportStudentData = () => {
    toast.success("Hệ thống đang xuất dữ liệu danh sách học sinh (.xlsx)...");
  };

  const handleDeleteSelected = () => {
    setStudents(prev => prev.filter(s => !selectedStudentIds.includes(s.id)));
    setSelectedStudentIds([]);
    setDeleteOpen(false);
    toast.success("Đã xóa học sinh thành công khỏi danh sách lớp.");
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.student_code.trim() || !newStudent.full_name.trim()) {
      toast.error("Vui lòng điền đầy đủ Mã học sinh và Họ tên!");
      return;
    }

    if (students.some(s => s.student_code.trim().toUpperCase() === newStudent.student_code.trim().toUpperCase())) {
      toast.error("Mã học sinh này đã tồn tại trong danh sách lớp!");
      return;
    }

    const studentToAdd: MockStudent = {
      id: Date.now(),
      student_code: newStudent.student_code.trim().toUpperCase(),
      full_name: newStudent.full_name.trim(),
      gender: newStudent.gender,
      ethnicity: newStudent.ethnicity.trim() || "Kinh",
      status: StudentStatus.ACTIVE,
      parent_name: newStudent.parent_name.trim() || "Chưa cập nhật",
      parent_phone: newStudent.parent_phone.trim() || "Chưa cập nhật",
      image_url: null,
    };

    setStudents(prev => [studentToAdd, ...prev]);
    setAddOpen(false);
    setNewStudent({
      student_code: "",
      full_name: "",
      gender: Gender.MALE,
      ethnicity: "Kinh",
      parent_name: "",
      parent_phone: "",
    });
    toast.success(`Đã thêm học sinh ${studentToAdd.full_name} vào danh sách lớp.`);
  };

  return (
    <div className="space-y-6">
      {styleInject}

      {/* ── Action Buttons ─────────────────────────────────── */}
      <div className="flex justify-end items-center gap-2">
        {selectedStudentIds.length > 0 && (
          <Button
            variant="destructive"
            className="h-9 rounded-sm gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm animate-fade-in-up"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Xóa học sinh ({selectedStudentIds.length})
          </Button>
        )}

        <Button
          variant="outline"
          className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          onClick={() => setAddOpen(true)}
        >
          <UserPlus className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          Thêm học sinh
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger render={
            <Button
              variant="outline"
              className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm"
            >
              <span>Tiện ích</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          } />
          <DropdownMenuContent align="end" className="w-56 rounded-sm border border-border bg-popover p-1 shadow-md ring-1 ring-foreground/5 outline-none">
            <DropdownMenuItem 
              onClick={handleExportTemplate} 
              className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              Xuất mẫu import (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => setImportOpen(true)} 
              className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
            >
              <Upload className="h-3.5 w-3.5 text-muted-foreground" />
              Nhập từ excel
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={handleExportStudentData} 
              className="rounded-sm text-xs py-1.5 px-2 hover:bg-secondary flex items-center gap-2 cursor-pointer font-medium"
            >
              <FileDown className="h-3.5 w-3.5 text-muted-foreground" />
              Xuất excel thông tin học sinh
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>



      {/* ── [3] Filter Bar ─────────────────────────────────── */}
      <Card className="rounded-sm border border-border bg-card shadow-none">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                id="student-search"
                placeholder="Tìm kiếm theo mã số hoặc tên học sinh..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
              />
            </div>
            
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground font-semibold whitespace-nowrap">Giới tính:</span>
              <Select value={genderFilter} onValueChange={(v) => { if (v) { setGenderFilter(v); setCurrentPage(1); } }}>
                <SelectTrigger className="w-32 rounded-sm border-border bg-background hover:bg-secondary h-9 text-xs focus:ring-1 focus:ring-ring transition-all font-medium cursor-pointer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">Tất cả</SelectItem>
                  {getAllGenders().map((g) => (
                    <SelectItem key={g.value} value={g.value} className="text-xs">{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── [4] Table Card (with horizontal status tabs) ─── */}
      <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
        {/* Horizontal tabs replacing status dropdown filter */}
        <div className="border-b border-border bg-secondary/15 px-4 flex flex-wrap gap-1">
          <button
            onClick={() => { setStatusFilter("ALL"); setCurrentPage(1); }}
            className={cn(
              "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
              statusFilter === "ALL"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Tất cả
            <span className={cn(
              "rounded-full px-1.5 py-0.5 text-[9px] font-bold font-mono transition-colors",
              statusFilter === "ALL" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {getCountForStatus("ALL")}
            </span>
          </button>
          {getAllStudentStatuses().map((tab) => {
            const isActive = statusFilter === tab.value;
            const count = getCountForStatus(tab.value);
            return (
              <button
                key={tab.value}
                onClick={() => { setStatusFilter(tab.value); setCurrentPage(1); }}
                className={cn(
                  "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                <span className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9px] font-bold font-mono transition-colors",
                  isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[720px] border-collapse">
              <TableHeader className="bg-secondary/20">
                <TableRow className="border-b border-border">
                  <TableHead className="w-12 text-center py-3">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={isAllPageSelected}
                        onCheckedChange={toggleSelectAllPage}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="w-12 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">STT</TableHead>
                  <TableHead
                    className="w-36 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer select-none group hover:bg-accent transition-colors"
                    onClick={() => toggleSort("code")}
                  >
                    <span className="flex items-center gap-1">
                      Mã học sinh
                      <SortIconDisplay field="code" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead
                    className="text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer select-none group hover:bg-accent transition-colors"
                    onClick={() => toggleSort("name")}
                  >
                    <span className="flex items-center gap-1">
                      Họ và tên
                      <SortIconDisplay field="name" sortField={sortField} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead className="w-24 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">Giới tính</TableHead>
                  <TableHead className="w-24 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">Dân tộc</TableHead>
                  <TableHead className="w-56 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">Thông tin Phụ huynh</TableHead>
                  <TableHead className="w-32 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">Trạng thái</TableHead>
                  <TableHead className="w-16 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">Xem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs text-foreground">
                {isLoading ? (
                  Array.from({ length: Math.min(pageSize, 5) }).map((_, i) => (
                    <TableRowSkeleton key={i} />
                  ))
                ) : pageStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-48 text-center bg-card">
                      <div className="flex flex-col items-center gap-2.5 text-muted-foreground py-6">
                        <Users className="h-10 w-10 text-muted-foreground/30" />
                        <p className="text-sm font-semibold">Không tìm thấy học sinh</p>
                        <p className="text-xs">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  pageStudents.map((student, idx) => {
                    const isSelected = selectedStudentIds.includes(student.id);
                    return (
                      <TableRow
                        key={student.id}
                        className={cn(
                          "border-b border-border transition-all duration-200 animate-fade-in-up hover-spotlight",
                          isSelected ? "bg-accent/40" : "hover:bg-accent/30"
                        )}
                        style={{ animationDelay: `${idx * 40}ms`, opacity: 0 }}
                      >
                        <TableCell className="text-center py-2.5">
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelectStudent(student.id)}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground font-medium text-xs">
                          {startIdx + idx + 1}
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-primary font-bold">
                          {student.student_code}
                        </TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar size="default" className="rounded-[6px] after:rounded-[6px] border border-border/50 shrink-0 shadow-sm">
                              <AvatarImage src={student.image_url ?? undefined} className="rounded-[6px]" />
                              <AvatarFallback className="rounded-[6px] text-[10px] font-bold bg-primary/10 text-primary">
                                {getInitials(student.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-bold text-foreground hover:text-primary transition-colors cursor-pointer truncate">
                                {student.full_name}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{getGenderLabel(student.gender)}</TableCell>
                        <TableCell className="font-medium">{student.ethnicity}</TableCell>
                        <TableCell className="py-2.5">
                          <p className="font-semibold text-foreground">{student.parent_name}</p>
                          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{student.parent_phone}</p>
                        </TableCell>
                        <TableCell>
                          {getStudentStatusBadge(student.status)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-[4px] bg-secondary/80 hover:bg-primary hover:text-primary-foreground border border-border active:scale-[0.9] transition-all cursor-pointer shadow-sm"
                            aria-label={`Xem hồ sơ ${student.full_name}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* ── [6] Pagination Footer ─────────────────────── */}
          {!isLoading && (
            <div className="flex items-center justify-between px-4 py-3.5 border-t border-border bg-card flex-wrap gap-3">
              {/* Trái: Summary + Dropdown số dòng */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                <span>
                  Hiển thị{" "}
                  <span className="font-semibold text-foreground font-mono">
                    {totalStudents === 0 ? 0 : startIdx + 1}
                  </span>
                  {" – "}
                  <span className="font-semibold text-foreground font-mono">{endIdx}</span>
                  {" / "}
                  <span className="font-semibold text-foreground font-mono">{totalStudents}</span>
                  {" học sinh"}
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => { if (v) { setPageSize(Number(v)); setCurrentPage(1); } }}
                >
                  <SelectTrigger className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 10, 20, 50].map((n) => (
                      <SelectItem key={n} value={String(n)} className="text-xs">{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span>dòng / trang</span>
              </div>

              {/* Phải: Pagination */}
              <Pagination className="w-auto mx-0 justify-end">
                <PaginationContent className="gap-1">
                  <PaginationItem>
                    <PaginationPrevious
                      text="Trước"
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (safePage > 1) setCurrentPage(safePage - 1); }}
                      className={cn(
                        "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                        safePage === 1 ? "pointer-events-none opacity-40" : ""
                      )}
                    />
                  </PaginationItem>
                  {pageRange.map((page, i) =>
                    page === "ellipsis" ? (
                      <PaginationItem key={`ellipsis-${i}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={page}>
                        <PaginationLink
                          href="#"
                          isActive={page === safePage}
                          onClick={(e) => { e.preventDefault(); setCurrentPage(page as number); }}
                          className={cn(
                            "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                            page === safePage 
                              ? "bg-primary text-primary-foreground border-primary font-bold" 
                              : "border-border bg-card hover:bg-secondary text-foreground"
                          )}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}
                  <PaginationItem>
                    <PaginationNext
                      text="Sau"
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (safePage < totalPages) setCurrentPage(safePage + 1); }}
                      className={cn(
                        "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                        safePage === totalPages ? "pointer-events-none opacity-40" : ""
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Thêm Học Sinh Dialog ────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">Thêm Học Sinh Mới</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-normal">
              Nhập các thông tin cơ bản để thêm học sinh mới vào danh sách lớp hiện tại.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddStudentSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="add-student-code" className="text-[10px] font-bold text-muted-foreground uppercase">Mã học sinh <span className="text-destructive">*</span></label>
                <Input
                  id="add-student-code"
                  placeholder="HS-2026-xxx"
                  value={newStudent.student_code}
                  onChange={(e) => setNewStudent(prev => ({ ...prev, student_code: e.target.value }))}
                  className="h-8 text-xs rounded-sm border-border"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="add-student-name" className="text-[10px] font-bold text-muted-foreground uppercase">Họ và tên <span className="text-destructive">*</span></label>
                <Input
                  id="add-student-name"
                  placeholder="Nguyễn Văn A"
                  value={newStudent.full_name}
                  onChange={(e) => setNewStudent(prev => ({ ...prev, full_name: e.target.value }))}
                  className="h-8 text-xs rounded-sm border-border"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Giới tính</label>
                <Select 
                  value={newStudent.gender} 
                  onValueChange={(val) => setNewStudent(prev => ({ ...prev, gender: val as Gender }))}
                >
                  <SelectTrigger className="w-full rounded-sm border-border h-8 text-xs cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {getAllGenders().map((g) => (
                      <SelectItem key={g.value} value={g.value} className="text-xs">{g.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label htmlFor="add-student-ethnicity" className="text-[10px] font-bold text-muted-foreground uppercase">Dân tộc</label>
                <Input
                  id="add-student-ethnicity"
                  value={newStudent.ethnicity}
                  onChange={(e) => setNewStudent(prev => ({ ...prev, ethnicity: e.target.value }))}
                  className="h-8 text-xs rounded-sm border-border"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="add-parent-name" className="text-[10px] font-bold text-muted-foreground uppercase">Họ tên Phụ huynh</label>
                <Input
                  id="add-parent-name"
                  placeholder="Nguyễn Văn B"
                  value={newStudent.parent_name}
                  onChange={(e) => setNewStudent(prev => ({ ...prev, parent_name: e.target.value }))}
                  className="h-8 text-xs rounded-sm border-border"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="add-parent-phone" className="text-[10px] font-bold text-muted-foreground uppercase">SĐT liên hệ</label>
                <Input
                  id="add-parent-phone"
                  placeholder="09xxxxxxxx"
                  value={newStudent.parent_phone}
                  onChange={(e) => setNewStudent(prev => ({ ...prev, parent_phone: e.target.value }))}
                  className="h-8 text-xs rounded-sm border-border"
                />
              </div>
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <DialogClose render={
                <Button type="button" variant="outline" className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer">
                  Hủy bỏ
                </Button>
              } />
              <Button type="submit" className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer">
                Lưu lại
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Xác Nhận Xóa Học Sinh Dialog ───────────────────── */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive">Xác nhận xóa học sinh</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-normal">
              Bạn có chắc chắn muốn xóa <span className="font-bold text-foreground font-mono">{selectedStudentIds.length}</span> học sinh đã chọn khỏi danh sách lớp chủ nhiệm này không? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <DialogClose render={
              <Button variant="outline" className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer">
                Hủy bỏ
              </Button>
            } />
            <Button 
              variant="destructive"
              onClick={handleDeleteSelected}
              className="rounded-sm text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/95 active:scale-[0.98] transition-all cursor-pointer"
            >
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Import Excel Dialog ───────────────────────────────── */}
      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) setSelectedFile(null);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-sm border-border bg-card">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-bold text-foreground">Import danh sách từ Excel</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-normal">
              Tải lên bảng dữ liệu dạng file Excel (.xlsx hoặc .xls) để thêm nhanh danh sách học sinh vào lớp chủ nhiệm hiện tại.
            </DialogDescription>
          </DialogHeader>

          <div
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed p-8 text-center cursor-pointer transition-all",
              selectedFile
                ? "border-primary/50 bg-primary/3 scale-[1.01]"
                : "border-border bg-secondary/35 hover:border-primary/40 hover:bg-secondary/60"
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className={cn("rounded-full p-3 transition-colors", selectedFile ? "bg-primary/15" : "bg-muted")}>
              <Upload className={cn("h-6 w-6 transition-colors", selectedFile ? "text-primary" : "text-muted-foreground")} />
            </div>
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-xs font-bold text-primary truncate max-w-[280px]">{selectedFile.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  Dung lượng: <span className="font-semibold text-foreground font-mono">{(selectedFile.size / 1024).toFixed(1)} KB</span>
                </p>
                <p className="text-[9px] text-primary/60 font-semibold underline mt-1">Nhấp để thay đổi file khác</p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-xs font-bold text-foreground">Kéo thả file Excel vào đây</p>
                <p className="text-[10px] text-muted-foreground">hoặc nhấn để duyệt file trên thiết bị</p>
              </div>
            )}
            <span className="text-[9px] text-muted-foreground bg-secondary px-2.5 py-1 rounded-sm border border-border/50 font-mono">
              Hỗ trợ: .xlsx, .xls (Tối đa 5MB)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <DialogClose render={
              <Button variant="outline" className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer">
                Hủy bỏ
              </Button>
            } />
            <Button 
              disabled={!selectedFile} 
              className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
            >
              <Upload className="h-3.5 w-3.5" />
              Tiến hành Nhập
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const styleInject = (
  <style dangerouslySetInnerHTML={{ __html: `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .animate-fade-in-up {
      opacity: 0;
      animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .hover-spotlight {
      position: relative;
    }
    .hover-spotlight::after {
      content: '';
      position: absolute;
      inset: 0;
      border-left: 2px solid var(--primary);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;
    }
    .hover-spotlight:hover::after {
      opacity: 1;
    }
  `}} />
);
