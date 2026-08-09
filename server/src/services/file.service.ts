import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getS3Client } from "../config/s3";
import config from "../config/db";
import * as fileRepo from "../repositories/file.repository";
import * as jobRepo from "../repositories/job.repository";
import { getFileQueue } from "../queues/fileQueue";
import { FileStatus, JobStatus } from "@prisma/client";
import CustomError from "../models/CustomError";

export async function uploadFile(
  tenantId: string,
  userId: string,
  file: Express.Multer.File,
) {
  const bucketName = config.aws.s3BucketName;
  const key = `${tenantId}/${Date.now()}-${file.originalname}`;

  const client = getS3Client();

  // 1. Upload to S3
  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }),
  );

  // 2. Create File in DB
  const dbFile = await fileRepo.createFile({
    tenantId,
    originalName: file.originalname,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    s3Key: key,
    uploadedById: userId,
    status: FileStatus.pending,
  });

  // 3. Create Job in DB
  const dbJob = await jobRepo.createJob({
    tenantId,
    fileId: dbFile.id,
    status: JobStatus.pending,
  });

  // 4. Enqueue BullMQ Job
  const queue = getFileQueue();
  await queue.add("process-file", {
    tenantId,
    fileId: dbFile.id,
    jobId: dbJob.id,
    userId, // Passed for targeted Socket.io notification later
  });

  return { file: dbFile, jobId: dbJob.id };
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
  const result = await fileRepo.listFiles(
    tenantId,
    page,
    limit,
    filters,
    search,
    sortBy,
    sortOrder,
  );

  const client = getS3Client();
  const bucketName = config.aws.s3BucketName;

  result.files = await Promise.all(
    result.files.map(async (file: any) => {
      let thumbnailUrl = null;
      if (file.metadata && file.metadata.thumbnailKey) {
        const command = new GetObjectCommand({
          Bucket: bucketName,
          Key: file.metadata.thumbnailKey,
        });
        thumbnailUrl = await getSignedUrl(client, command, { expiresIn: 900 });
      }
      return { ...file, thumbnailUrl };
    }),
  );

  return result;
}

export async function getDownloadUrl(tenantId: string, fileId: string) {
  const file = await fileRepo.findFileById(tenantId, fileId);
  if (!file) {
    throw new CustomError("File not found", 404);
  }

  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: config.aws.s3BucketName,
    Key: file.s3Key,
  });

  // URL expires in 15 minutes
  const url = await getSignedUrl(client, command, { expiresIn: 900 });
  return { url };
}

export async function getFileStatus(tenantId: string, fileId: string) {
  const file = await fileRepo.findFileById(tenantId, fileId);
  if (!file) {
    throw new CustomError("File not found", 404);
  }
  return { status: file.status, metadata: file.metadata };
}

export async function softDeleteFile(tenantId: string, fileId: string) {
  const file = await fileRepo.findFileById(tenantId, fileId);
  if (!file) {
    throw new CustomError("File not found", 404);
  }

  await fileRepo.softDeleteFile(tenantId, fileId);

  // Enqueue cleanup job
  const queue = getFileQueue();
  await queue.add("cleanup-file", {
    tenantId,
    s3Key: file.s3Key,
  });

  return { success: true };
}

export async function retryFailedJob(tenantId: string, jobId: string) {
  const job = await jobRepo.findJobById(tenantId, jobId);
  if (!job) {
    throw new CustomError("Job not found", 404);
  }
  if (job.status !== JobStatus.failed) {
    throw new CustomError("Only failed jobs can be retried", 400);
  }

  // Find the file to get uploader's userId for notifications
  const file = await fileRepo.findFileById(tenantId, job.fileId);
  if (!file) {
    throw new CustomError("File not found", 404);
  }

  // Update DB status back to pending
  await jobRepo.updateJobStatus(jobId, JobStatus.pending);
  await fileRepo.updateFileStatus(job.fileId, FileStatus.pending);

  // Enqueue BullMQ job again
  const queue = getFileQueue();
  await queue.add("process-file", {
    tenantId,
    fileId: job.fileId,
    jobId,
    userId: file.uploadedById,
  });

  return { success: true, message: "Job re-queued" };
}
