export interface ImportFailedRow {
    row: number;
    full_name: string;
    reason: string;
}

export interface ImportResultResponse {
    message: string;
    total_rows: number;
    success_count: number;
    failed_rows: ImportFailedRow[];
}