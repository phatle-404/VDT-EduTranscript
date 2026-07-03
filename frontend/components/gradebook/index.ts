import dynamic from "next/dynamic";

export { ActionButtons } from "./ActionButtons";
export { FilterBar } from "./FilterBar";
export { ImportDialog } from "./ImportDialog";
export { SubjectTabs } from "./SubjectTabs";
export { UnsavedWarning } from "./UnsavedWarning";

export const GradeTable = dynamic(
  () => import("./GradeTable").then((m) => m.GradeTable),
  { ssr: false },
);
export const ExportDialog = dynamic(
  () => import("./ExportDialog").then((m) => m.ExportDialog),
  { ssr: false },
);
export const ProofModal = dynamic(
  () => import("./ProofModal").then((m) => m.ProofModal),
  { ssr: false },
);
