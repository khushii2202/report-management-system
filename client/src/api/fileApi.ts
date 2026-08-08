import { HTTP, API_ENDPOINTS } from "./endpoints";
import { makeRequest } from "./makeRequest";
import { ListFilesResponse } from "../types/file";

export const fileApi = {
  listFiles: async (page = 1, limit = 10, search?: string, sortBy?: string, sortOrder?: string, status?: string, type?: string, uploadedBy?: string) => {
    return makeRequest<{ data: ListFilesResponse }>({
      method: HTTP.GET,
      url: API_ENDPOINTS.FILES,
      params: { page, limit, status, type, uploadedBy, search, sortBy, sortOrder },
    });
  },

  uploadFile: async (file: File, onUploadProgress?: (progressEvent: any) => void) => {
    const formData = new FormData();
    formData.append("file", file);

    return makeRequest<{ data: any }>({
      method: HTTP.POST,
      url: API_ENDPOINTS.FILE_UPLOAD,
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress,
    });
  },

  deleteFile: async (fileId: string) => {
    return makeRequest<{ data: any }>({
      method: HTTP.DELETE,
      url: `${API_ENDPOINTS.FILES}/${fileId}`,
    });
  },

  downloadFile: async (fileId: string) => {
    return makeRequest<{ data: { url: string } }>({
      method: HTTP.GET,
      url: API_ENDPOINTS.FILE_DOWNLOAD(fileId),
    });
  },

  retryJob: async (jobId: string) => {
    return makeRequest<{ data: any }>({
      method: HTTP.GET,
      url: `/jobs/${jobId}/retry`,
    });
  },
};
