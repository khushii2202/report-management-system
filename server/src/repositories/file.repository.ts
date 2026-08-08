import prisma from "../client/prisma";
import { FileStatus, Prisma } from "@prisma/client";

export async function createFile(data: Prisma.FileUncheckedCreateInput) {
  return prisma.file.create({ data });
}

export async function findFileById(tenantId: string, fileId: string) {
  return prisma.file.findFirst({
    where: { id: fileId, tenantId, deletedAt: null },
  });
}

export async function updateFileStatus(
  fileId: string,
  status: FileStatus,
  metadata?: any,
) {
  const dataToUpdate: Prisma.FileUpdateInput = { status };
  if (metadata) {
    dataToUpdate.metadata = metadata;
  }
  return prisma.file.update({
    where: { id: fileId },
    data: dataToUpdate,
  });
}

export async function listFiles(
  tenantId: string,
  page: number,
  limit: number,
  filters?: { status?: FileStatus; type?: string; uploadedBy?: string },
  search?: string,
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
) {
  const skip = (page - 1) * limit;
  const where: Prisma.FileWhereInput = { tenantId, deletedAt: null };

  if (filters?.status) where.status = filters.status;
  if (filters?.type) where.mimeType = { startsWith: filters.type }; // simple prefix match
  if (filters?.uploadedBy) {
    where.uploadedBy = { email: { contains: filters.uploadedBy, mode: "insensitive" } };
  }

  if (search) {
    where.originalName = { contains: search, mode: "insensitive" };
  }

  // Ensure sortBy is valid to prevent injection/errors
  const validSortColumns = ["originalName", "sizeBytes", "createdAt"];
  const orderBy: Prisma.FileOrderByWithRelationInput =
    validSortColumns.includes(sortBy)
      ? { [sortBy]: sortOrder }
      : { createdAt: "desc" };

  const [files, total] = await Promise.all([
    prisma.file.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        jobs: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        uploadedBy: {
          select: { email: true }
        }
      },
    }),
    prisma.file.count({ where }),
  ]);

  return { files, total, page, limit };
}

export async function softDeleteFile(tenantId: string, fileId: string) {
  return prisma.file.updateMany({
    where: { id: fileId, tenantId },
    data: { deletedAt: new Date() },
  });
}
