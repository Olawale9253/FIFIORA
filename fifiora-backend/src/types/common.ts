export type ID = string;

export interface ImageAsset {
  id?: ID;
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}