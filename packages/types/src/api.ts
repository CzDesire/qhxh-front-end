export interface ApiResponse<T = unknown> {
  code: number;
  msg: string;
  data: T;
}

export interface PaginationParams {
  pageNum: number;
  pageSize: number;
}

export interface Pagination<T> {
  total: number;
  rows: T[];
  pageNum: number;
  pageSize: number;
}

export interface ApiError extends Error {
  code: number;
  message: string;
}
