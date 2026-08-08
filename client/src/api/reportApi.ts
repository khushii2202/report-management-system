import { makeRequest } from "./makeRequest";

export interface ReportSummary {
  totalFiles: number;
  totalStorageBytes: number;
  filesPerStatus: Record<string, number>;
  filesThisWeek: number;
  activeUsers: number;
  jobsQueued: number;
  filesPerDay: { date: string; count: number }[];
}

export const reportApi = {
  getSummary: (days: number = 30) => {
    return makeRequest<{ data: ReportSummary }>({
      method: "GET",
      url: `/reports/summary?days=${days}`,
    });
  },
};
