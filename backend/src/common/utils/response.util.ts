export interface SuccessResponse<T> {
  success: true;
  data: T;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export interface PaginatedData<T> {
  items: T[];
  meta: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export function successResponse<T>(data: T): SuccessResponse<T> {
  return { success: true, data };
}

export function paginatedResponse<T>(
  items: T[],
  meta: { page: number; page_size: number; total: number; total_pages: number },
): SuccessResponse<PaginatedData<T>> {
  return {
    success: true,
    data: {
      items,
      meta,
    },
  };
}

export function errorResponse(code: string, message: string): ErrorResponse {
  return {
    success: false,
    error: { code, message },
  };
}
