"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StudentGradeRow } from "@/types/gradebook";
import { Media } from "@/types/media";
import { gradebookService } from "@/services/gradebook";
import {
  UploadCloud,
  Trash2,
  AlertCircle,
  RotateCw,
  FileText,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  FileCheck,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface ProofModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentGradeRow | null;
  assignmentId: number;
  initialType: "MIDTERM" | "FINAL" | "FREQUENT";
  scoreIndex?: number;
  isLocked: boolean;
  onProofsUpdated: (studentId: number, updatedProofs: Media[]) => void;
}

export function ProofModal({
  open,
  onOpenChange,
  student,
  assignmentId,
  initialType,
  scoreIndex,
  isLocked,
  onProofsUpdated,
}: ProofModalProps) {
  const [isUploading, setIsUploading] = React.useState(false);
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([]);
  const [previewFile, setPreviewFile] = React.useState<Media | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<number | null>(null);
  const [rotateAngle, setRotateAngle] = React.useState(0);
  const [zoomScale, setZoomScale] = React.useState(1);
  const [panOffset, setPanOffset] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const [contrast, setContrast] = React.useState(100);
  const [brightness, setBrightness] = React.useState(100);
  const [isInverted, setIsInverted] = React.useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);

  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setPreviewFile(null);
      setSelectedFiles([]);
      setRotateAngle(0);
      setZoomScale(1);
      setPanOffset({ x: 0, y: 0 });
      setIsDragging(false);
      setContrast(100);
      setBrightness(100);
      setIsInverted(false);
      setIsSidebarCollapsed(false);
    }
  }

  const [prevPreviewFile, setPrevPreviewFile] = React.useState<Media | null>(
    null,
  );
  if (previewFile !== prevPreviewFile) {
    setPrevPreviewFile(previewFile);
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setRotateAngle(0);
    setContrast(100);
    setBrightness(100);
    setIsInverted(false);
    setIsSidebarCollapsed(false);
  }

  const activeProofs = React.useMemo(() => {
    if (!student) return [];
    return student.score_proofs.filter((p) => {
      if (initialType === "FREQUENT") {
        return p.proof_type === "FREQUENT" && p.score_index === scoreIndex;
      }
      return p.proof_type === initialType;
    });
  }, [student, initialType, scoreIndex]);

  const imageProofs = React.useMemo(() => {
    return activeProofs.filter(
      (p) => !p.image_url.toLowerCase().endsWith(".pdf"),
    );
  }, [activeProofs]);

  const previewImageIndex = React.useMemo(() => {
    if (!previewFile) return -1;
    return imageProofs.findIndex((p) => p.id === previewFile.id);
  }, [previewFile, imageProofs]);

  const typeLabel = initialType === "MIDTERM" ? "Giữa kỳ" : "Cuối kỳ";

  if (!student) return null;

  const compressImage = async (file: File): Promise<File> => {
    if (file.type === "application/pdf") return file;

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          const MAX_SIZE = 1600;
          if (width > height) {
            if (width > MAX_SIZE) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: "image/jpeg",
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            },
            "image/jpeg",
            0.85,
          );
        };
        img.onerror = () => resolve(file);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    addFiles(files);
  };

  const addFiles = (files: File[]) => {
    const validFiles: File[] = [];
    const MAX_FILE_SIZE = 2 * 1024 * 1024;

    for (const file of files) {
      const isImage = file.type.startsWith("image/");
      const isPdf = file.type === "application/pdf";

      if (!isImage && !isPdf) {
        toast.error(
          `Định dạng file ${file.name} không hỗ trợ (chỉ nhận ảnh hoặc PDF)`,
        );
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast.error(`File ${file.name} vượt quá dung lượng tối đa 2MB`);
        continue;
      }

      validFiles.push(file);
    }

    if (activeProofs.length + selectedFiles.length + validFiles.length > 5) {
      toast.error("Một cột điểm chỉ được upload tối đa 5 file minh chứng");
      return;
    }

    setSelectedFiles((prev) => [...prev, ...validFiles]);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setIsUploading(true);

    try {
      const processedFiles: File[] = [];
      for (const file of selectedFiles) {
        if (file.type.startsWith("image/")) {
          const compressed = await compressImage(file);
          processedFiles.push(compressed);
        } else {
          processedFiles.push(file);
        }
      }

      const uploaded = await gradebookService.uploadScoreProofs(
        assignmentId,
        student.student_id,
        initialType,
        initialType === "FREQUENT" ? scoreIndex : undefined,
        processedFiles,
      );

      const newProofs = [...student.score_proofs, ...uploaded];
      onProofsUpdated(student.student_id, newProofs);
      setSelectedFiles([]);
      toast.success("Tải lên minh chứng thành công");
    } catch (err) {
      console.error(err);
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || "Lỗi khi upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const executeDelete = async (mediaId: number) => {
    if (!student) return;
    try {
      await gradebookService.deleteScoreProof(
        assignmentId,
        student.student_id,
        mediaId,
      );

      const updated = student.score_proofs.filter((p) => p.id !== mediaId);
      onProofsUpdated(student.student_id, updated);

      if (previewFile?.id === mediaId) {
        setPreviewFile(null);
      }
      toast.success("Xóa minh chứng thành công");
    } catch (err) {
      console.error(err);
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(
        axiosError.response?.data?.message || "Lỗi khi xóa minh chứng",
      );
    }
  };

  const handleDelete = (mediaId: number) => {
    if (isLocked) {
      toast.error("Bảng điểm đã khóa, không thể xóa minh chứng");
      return;
    }
    setConfirmDeleteId(mediaId);
  };

  const handleRotate = () => {
    setRotateAngle((prev) => (prev + 90) % 360);
  };

  const handlePrevImage = () => {
    if (previewImageIndex > 0) {
      setPreviewFile(imageProofs[previewImageIndex - 1]);
      setRotateAngle(0);
    }
  };

  const handleNextImage = () => {
    if (previewImageIndex < imageProofs.length - 1) {
      setPreviewFile(imageProofs[previewImageIndex + 1]);
      setRotateAngle(0);
    }
  };

  const handleZoomIn = () => setZoomScale((prev) => Math.min(prev + 0.25, 4));
  const handleZoomOut = () =>
    setZoomScale((prev) => Math.max(prev - 0.25, 0.5));
  const handleZoomReset = () => {
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  };
  const handleOpenNewTab = () => {
    if (previewFile) {
      window.open(previewFile.image_url, "_blank");
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (zoomScale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!isDragging) return;
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    setPanOffset({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLImageElement>) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`h-[80vh] md:h-[85vh] p-0 flex flex-col overflow-hidden bg-background rounded-lg border shadow-lg border-border transition-all duration-300 ease-in-out w-[95vw] ${
          previewFile ? "sm:max-w-7xl" : "sm:max-w-5xl"
        }`}
      >
        {/* Header */}
        <DialogHeader className="p-5 border-b border-border shrink-0 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-[6px] text-primary">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Quản lý Minh chứng — {typeLabel}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Học sinh:{" "}
                <span className="font-semibold text-foreground">
                  {student.full_name}
                </span>{" "}
                ({student.student_code})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Main Workspace */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Column 1: Upload & Staging */}
          <div
            className={`${isSidebarCollapsed ? "hidden" : "flex"} flex-col min-h-0 border-r border-border transition-all duration-300 ease-in-out ${
              previewFile ? "w-full md:w-[300px] shrink-0" : "w-full md:w-1/2"
            } ${activeProofs.length > 0 ? "order-2" : "order-1"}`}
          >
            {/* Section 1: Upload Zone */}
            {!isLocked && (
              <div className="px-5 pt-4 shrink-0">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(Array.from(e.dataTransfer.files));
                  }}
                  className="border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 rounded-lg p-5 text-center cursor-pointer transition-all duration-200"
                >
                  <input
                    type="file"
                    id="proof-file-input"
                    multiple
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <label
                    htmlFor="proof-file-input"
                    className="flex flex-col items-center gap-2 cursor-pointer w-full"
                  >
                    <div className="p-2.5 bg-muted rounded-full">
                      <UploadCloud className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-foreground">
                        Kéo thả hoặc Click để tải lên
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Hỗ trợ ảnh (JPG, PNG) hoặc PDF tối đa 2MB
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Section 2: Staging Area */}
            {selectedFiles.length > 0 && (
              <div className="px-5 pt-3 shrink-0 border-t border-border/60 mt-3">
                <div className="bg-muted/40 border border-border/85 rounded-lg p-3.5 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      Chờ tải lên ({selectedFiles.length})
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedFiles([])}
                      className="h-5 px-1.5 text-[10px] text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      Hủy hết
                    </Button>
                  </div>
                  <div className="space-y-1.5 max-h-[130px] overflow-y-auto pr-1">
                    {selectedFiles.map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs bg-background p-2 rounded border border-border/50 shadow-sm"
                      >
                        <div className="flex items-center gap-2.5 truncate min-w-0">
                          {file.type === "application/pdf" ? (
                            <FileText className="h-4 w-4 text-red-500 shrink-0" />
                          ) : (
                            <div className="h-6 w-6 rounded overflow-hidden shrink-0 border border-border bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={URL.createObjectURL(file)}
                                className="h-full w-full object-cover"
                                alt="thumbnail"
                              />
                            </div>
                          )}
                          <span className="truncate font-medium text-[11px] text-foreground">
                            {file.name}
                          </span>
                          <span className="text-[9px] text-muted-foreground font-mono shrink-0">
                            ({Math.round(file.size / 1024)} KB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSelectedFile(idx)}
                          className="text-muted-foreground hover:text-destructive p-1 hover:bg-muted rounded shrink-0 transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button
                    onClick={handleUpload}
                    disabled={isUploading}
                    className="w-full text-xs h-9 bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-sm flex items-center justify-center"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-2" />
                        Đang tải lên và nén...
                      </>
                    ) : (
                      <>
                        <FileCheck className="h-3.5 w-3.5 mr-2" />
                        Bắt đầu tải lên ({selectedFiles.length} tệp)
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Column 2: Uploaded Grid */}
          <div
            className={`${isSidebarCollapsed ? "hidden" : "flex"} flex-col min-h-0 transition-all duration-300 ease-in-out ${
              previewFile
                ? "w-full md:w-[340px] shrink-0 border-r border-border"
                : "w-full md:w-1/2"
            } ${activeProofs.length > 0 ? "order-1" : "order-2"}`}
          >
            <div className="flex-1 flex flex-col min-h-0 px-5 pt-3 pb-4">
              <span className="text-[10px] uppercase font-bold text-muted-foreground mb-2 shrink-0 whitespace-nowrap">
                Minh chứng đã lưu trữ ({activeProofs.length} / 5)
              </span>
              {activeProofs.length === 0 ? (
                <div className="flex-1 flex space-x-2 items-center justify-center p-6 border border-dashed border-border/80 rounded-lg text-muted-foreground min-h-[140px]">
                  <AlertCircle className="h-5 w-5 text-muted-foreground/50 mb-1.5" />
                  <p className="text-xs">Chưa có minh chứng lưu trữ</p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {activeProofs.map((proof) => {
                    const isPdf = proof.image_url
                      .toLowerCase()
                      .endsWith(".pdf");
                    const isSelected = previewFile?.id === proof.id;

                    return (
                      <div
                        key={proof.id}
                        className={`group flex items-center gap-3 rounded-lg border p-2 transition-all duration-200 ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border hover:border-muted-foreground/30 bg-card"
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="h-12 w-12 rounded-md overflow-hidden border border-border/50 bg-muted flex items-center justify-center shrink-0">
                          {isPdf ? (
                            <div className="flex flex-col items-center gap-0.5">
                              <FileText className="h-5 w-5 text-red-500" />
                              <span className="text-[7px] font-bold text-red-600">
                                PDF
                              </span>
                            </div>
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={proof.image_url}
                              alt="Proof thumbnail"
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-medium truncate">
                            {proof.image_url.split("/").pop()}
                          </p>
                          <p className="text-[9px] text-muted-foreground font-mono">
                            ID: {proof.id} ·{" "}
                            {new Date(proof.uploaded_at).toLocaleDateString(
                              "vi-VN",
                            )}
                          </p>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewFile(proof);
                              setRotateAngle(0);
                            }}
                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded"
                            title="Xem trước"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => handleDelete(proof.id)}
                              className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded"
                              title="Xóa minh chứng"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Preview Panel */}
          {previewFile && (
            <div className="hidden md:flex flex-1 bg-slate-950 border-l border-border flex-col relative min-h-0">
              <div className="absolute inset-0 flex flex-col min-h-0 bg-slate-950">
                {/* Preview Toolbar */}
                <div className="h-11 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between px-4 shrink-0 z-10 select-none">
                  <div className="flex items-center gap-2 min-w-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                      className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors shrink-0"
                      title={
                        isSidebarCollapsed
                          ? "Mở rộng thanh quản lý"
                          : "Thu gọn thanh quản lý (Xem rộng)"
                      }
                    >
                      {isSidebarCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronLeft className="h-4 w-4" />
                      )}
                    </Button>
                    <span className="text-[11px] font-bold text-neutral-300 font-mono truncate max-w-[180px]">
                      {previewFile.image_url.split("/").pop()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Zoom controls for image preview */}
                    {!previewFile.image_url.toLowerCase().endsWith(".pdf") && (
                      <div className="flex items-center gap-1.5 border-r border-neutral-800 pr-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={handleZoomOut}
                          disabled={zoomScale <= 0.5}
                          className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 disabled:opacity-30 transition-colors"
                          title="Thu nhỏ"
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                        </Button>
                        <span className="text-[10px] text-neutral-400 font-semibold font-mono w-10 text-center select-none">
                          {Math.round(zoomScale * 100)}%
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={handleZoomIn}
                          disabled={zoomScale >= 4}
                          className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 disabled:opacity-30 transition-colors"
                          title="Phóng to"
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                        </Button>
                        {zoomScale !== 1 && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={handleZoomReset}
                            className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                            title="Đặt lại zoom"
                          >
                            <Minimize2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Accessibility controls for image preview (Contrast, Invert, Brightness) */}
                    {!previewFile.image_url.toLowerCase().endsWith(".pdf") && (
                      <div className="flex items-center gap-1.5 border-r border-neutral-800 pr-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setIsInverted((prev) => !prev)}
                          className={`h-7 px-2 text-[10px] font-semibold transition-colors rounded ${
                            isInverted
                              ? "bg-primary/20 text-primary hover:bg-primary/30"
                              : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                          }`}
                          title="Đảo ngược màu sắc (Dễ đọc nét chữ mờ)"
                        >
                          Đảo màu
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setContrast((prev) => (prev === 100 ? 175 : 100))
                          }
                          className={`h-7 px-2 text-[10px] font-semibold transition-colors rounded ${
                            contrast > 100
                              ? "bg-primary/20 text-primary hover:bg-primary/30"
                              : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                          }`}
                          title="Tăng cường tương phản chữ viết"
                        >
                          Tương phản cao
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setBrightness((prev) => (prev === 100 ? 140 : 100))
                          }
                          className={`h-7 px-2 text-[10px] font-semibold transition-colors rounded ${
                            brightness > 100
                              ? "bg-primary/20 text-primary hover:bg-primary/30"
                              : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                          }`}
                          title="Tăng cường độ sáng tài liệu"
                        >
                          Tăng sáng
                        </Button>
                      </div>
                    )}

                    {!previewFile.image_url.toLowerCase().endsWith(".pdf") && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={handleRotate}
                        className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                        title="Xoay 90 độ"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </Button>
                    )}

                    {/* Open in a new tab */}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleOpenNewTab}
                      className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                      title="Mở tab mới (Kích thước gốc)"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </Button>

                    {!previewFile.image_url.toLowerCase().endsWith(".pdf") &&
                      imageProofs.length > 1 && (
                        <div className="flex items-center gap-1 border-l border-neutral-800 pl-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={previewImageIndex === 0}
                            onClick={handlePrevImage}
                            className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 disabled:opacity-30 transition-colors"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <span className="text-[10px] text-neutral-400 font-semibold font-mono select-none">
                            {previewImageIndex + 1} / {imageProofs.length}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={
                              previewImageIndex === imageProofs.length - 1
                            }
                            onClick={handleNextImage}
                            className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 disabled:opacity-30 transition-colors"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      )}

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setPreviewFile(null)}
                      className="h-7 w-7 text-neutral-300 hover:text-white hover:bg-neutral-800 border-l border-neutral-800 pl-2 ml-1 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Preview Container */}
                <div className="flex-1 overflow-hidden flex items-center justify-center p-6 relative bg-slate-950 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] bg-size-[20px_20px] select-none">
                  {previewFile.image_url.toLowerCase().endsWith(".pdf") ? (
                    <iframe
                      src={`${previewFile.image_url}#toolbar=0`}
                      className="w-full h-full border-0 bg-neutral-900 rounded-lg shadow-2xl"
                      title="PDF Preview"
                    />
                  ) : (
                    <div className="max-w-full max-h-[65vh] flex items-center justify-center relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewFile.image_url}
                        alt="Exam proof preview"
                        draggable={false}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        style={{
                          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomScale}) rotate(${rotateAngle}deg)`,
                          transition: isDragging
                            ? "none"
                            : "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                          cursor:
                            zoomScale > 1
                              ? isDragging
                                ? "grabbing"
                                : "grab"
                              : "default",
                          touchAction: "none",
                          filter: `contrast(${contrast}%) brightness(${brightness}%) ${
                            isInverted ? "invert(1) hue-rotate(180deg)" : ""
                          }`,
                        }}
                        className="max-h-[65vh] max-w-full object-contain rounded shadow-2xl bg-white/5 border border-white/10 select-none pointer-events-auto transition-transform"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border shrink-0 bg-muted/30 flex justify-end">
          <Button
            onClick={() => onOpenChange(false)}
            className="text-xs h-8 px-4 bg-foreground text-background hover:bg-foreground/90 font-medium"
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
      <ConfirmDialog
        open={confirmDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
        title="Xác nhận xóa minh chứng"
        description="Bạn có chắc chắn muốn xóa file minh chứng này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        onConfirm={async () => {
          if (confirmDeleteId !== null) {
            await executeDelete(confirmDeleteId);
          }
        }}
        variant="destructive"
      />
    </Dialog>
  );
}
