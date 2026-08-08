export type FileStatus = "pending" | "processing" | "processed" | "failed";

export interface FileItem {
  id: string;
  tenantId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: FileStatus;
  metadata: any;
  createdAt: string;
  updatedAt: string;
  uploadedById: string;
  thumbnailUrl?: string;
  jobs?: { id: string; status: string }[];
  uploadedBy?: { email: string };
}

export interface ListFilesResponse {
  files: FileItem[];
  total: number;
  page: number;
  limit: number;
}
