import prisma from "../client/prisma";
import { JobStatus, Prisma } from "@prisma/client";

export async function createJob(data: Prisma.JobUncheckedCreateInput) {
  return prisma.job.create({ data });
}

export async function findJobById(tenantId: string, jobId: string) {
  return prisma.job.findFirst({
    where: { id: jobId, tenantId },
  });
}

export async function updateJobStatus(
  jobId: string,
  status: JobStatus,
  error?: string
) {
  const data: Prisma.JobUpdateInput = { status };
  if (error) {
    data.lastError = error;
  }
  
  if (status === JobStatus.failed) {
    data.attempts = { increment: 1 };
  }

  return prisma.job.update({
    where: { id: jobId },
    data,
  });
}
