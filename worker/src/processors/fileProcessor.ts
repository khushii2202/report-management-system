import { Job } from "bullmq";
import { PrismaClient, JobStatus, FileStatus } from "@prisma/client";
import { io } from "socket.io-client";
import * as dotenv from "dotenv";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import pdfParse from "pdf-parse";
import sharp from "sharp";

// Initialize env and Prisma inside worker context
dotenv.config();
const prisma = new PrismaClient();

// Connect a socket client to the main API server to emit events
const SOCKET_URL = process.env.API_URL || "http://localhost:3000";
const socket = io(SOCKET_URL);

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
  forcePathStyle: true,
});
const BUCKET_NAME = process.env.S3_BUCKET_NAME || "rms-uploads";

interface FileProcessJob {
  tenantId: string;
  fileId: string;
  jobId: string;
  userId: string;
}

export default async function fileProcessor(job: Job<any>) {
  if (job.name === "cleanup-file") {
    const { s3Key } = job.data;
    console.log(`Cleaning up file ${s3Key} from S3...`);
    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: process.env.S3_BUCKET_NAME || "rms-uploads",
          Key: s3Key,
        }),
      );
      console.log(`Successfully deleted ${s3Key} from S3.`);
    } catch (err) {
      console.error(`Failed to delete ${s3Key} from S3:`, err);
      throw err;
    }
    return;
  }

  const { tenantId, fileId, jobId, userId } = job.data;
  console.log(`Processing job ${jobId} for file ${fileId}...`);

  try {
    // 1. Mark Job and File as processing
    await prisma.$transaction([
      prisma.job.update({
        where: { id: jobId },
        data: { status: JobStatus.processing },
      }),
      prisma.file.update({
        where: { id: fileId },
        data: { status: FileStatus.processing },
      }),
    ]);

    // Notify client that processing has started
    socket.emit("worker:fileProcessed", {
      userId,
      fileId,
      status: "processing",
    });

    const file = await prisma.file.findUnique({ where: { id: fileId } });
    if (!file) throw new Error("File not found in database");

    // 2. Fetch from S3 and extract metadata
    const getCommand = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: file.s3Key,
    });

    const s3Response = await s3Client.send(getCommand);
    if (!s3Response.Body)
      throw new Error("Failed to retrieve file body from S3");

    const fileBuffer = Buffer.from(
      await s3Response.Body.transformToByteArray(),
    );

    let metadata: any = {};
    if (file.mimeType.includes("pdf")) {
      const pdfData = await pdfParse(fileBuffer);
      metadata = { pages: pdfData.numpages };
    } else if (file.mimeType.includes("image")) {
      const imageMeta = await sharp(fileBuffer).metadata();
      metadata = { width: imageMeta.width, height: imageMeta.height };

      // Generate and upload thumbnail
      const thumbnailBuffer = await sharp(fileBuffer)
        .resize(200, 200, { fit: "inside" })
        .png()
        .toBuffer();
      const thumbKey = `${file.s3Key}_thumb.png`;
      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: thumbKey,
          Body: thumbnailBuffer,
          ContentType: "image/png",
        }),
      );
      metadata.thumbnailKey = thumbKey;
    } else if (file.mimeType.includes("wordprocessingml.document")) {
      metadata = { format: "docx" };
    }

    // 3. Mark completed
    await prisma.$transaction([
      prisma.job.update({
        where: { id: jobId },
        data: { status: JobStatus.completed },
      }),
      prisma.file.update({
        where: { id: fileId },
        data: { status: FileStatus.processed, metadata },
      }),
    ]);

    // 4. Notify client via direct Socket.io emit
    // Send a message to the Express server so it can relay to the frontend room
    socket.emit("worker:fileProcessed", {
      userId,
      fileId,
      status: "processed",
      metadata,
    });

    console.log(`Job ${jobId} completed successfully.`);
  } catch (error: any) {
    console.error(`Job ${jobId} failed:`, error);

    // Mark failed
    await prisma.$transaction([
      prisma.job.update({
        where: { id: jobId },
        data: {
          status: JobStatus.failed,
          lastError: error.message || "Unknown error",
          attempts: { increment: 1 },
        },
      }),
      prisma.file.update({
        where: { id: fileId },
        data: { status: FileStatus.failed },
      }),
    ]);

    // Notify failure
    socket.emit("worker:fileProcessed", {
      userId,
      fileId,
      status: "failed",
    });

    throw error; // BullMQ needs to know it failed
  }
}
