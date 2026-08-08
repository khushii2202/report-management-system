import { Request, Response } from "express";
import { sendSuccess } from "../helpers/defaultResponseHelper";
import CustomError from "../models/CustomError";
import * as fileService from "../services/file.service";
import { FileStatus } from "@prisma/client";

export async function uploadFile(req: Request, res: Response) {
  const file = req.file;
  if (!file) {
    throw new CustomError("No file uploaded", 400);
  }

  // Spec: Accept PDF, DOCX, PNG, JPG (MIME checking).
  // We can do this here or in Multer, but we'll do an explicit check here to be safe and return 422 as per spec.
  const allowedMimeTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
  ];

  const ext = file.originalname ? file.originalname.split('.').pop()?.toLowerCase() : '';
  const allowedExtensions = ['pdf', 'docx', 'png', 'jpg', 'jpeg'];
  
  const isValidMime = allowedMimeTypes.includes(file.mimetype);
  const isValidExt = allowedExtensions.includes(ext || '');

  if (!isValidMime && !isValidExt) {
    throw new CustomError(
      `Invalid file type (Received: ${file.mimetype}, Ext: ${ext}). Only PDF, DOCX, PNG, and JPG are allowed`,
      422,
    );
  }

  // If Postman sent the wrong mimetype (like application/octet-stream) but extension is valid, patch it
  if (!isValidMime && isValidExt) {
    if (ext === 'pdf') file.mimetype = 'application/pdf';
    else if (ext === 'docx') file.mimetype = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    else if (ext === 'png') file.mimetype = 'image/png';
    else if (ext === 'jpg' || ext === 'jpeg') file.mimetype = 'image/jpeg';
  }

  const result = await fileService.uploadFile(
    req.tenant!.id,
    req.user!.id,
    file,
  );

  return sendSuccess(res, result, "File uploaded and processing started", 202);
}

export async function listFiles(req: Request, res: Response) {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  const status = req.query.status as FileStatus | undefined;
  const type = req.query.type as string | undefined;
  const uploadedBy = req.query.uploadedBy as string | undefined;

  const search = req.query.search as string | undefined;
  const sortBy = (req.query.sortBy as string) || "createdAt";
  const sortOrder = (req.query.sortOrder as "asc" | "desc") || "desc";

  const result = await fileService.listFiles(
    req.tenant!.id, 
    page, 
    limit, 
    { status, type, uploadedBy },
    search,
    sortBy,
    sortOrder
  );

  return sendSuccess(res, result);
}

export async function downloadFile(req: Request, res: Response) {
  const fileId = req.params.id as string;
  const result = await fileService.getDownloadUrl(req.tenant!.id, fileId);
  return sendSuccess(res, result);
}

export async function getFileStatus(req: Request, res: Response) {
  const fileId = req.params.id as string;
  const result = await fileService.getFileStatus(req.tenant!.id, fileId);
  return sendSuccess(res, result);
}

export async function deleteFile(req: Request, res: Response) {
  const fileId = req.params.id as string;
  await fileService.softDeleteFile(req.tenant!.id, fileId);
  return sendSuccess(res, null, "File queued for deletion");
}

export async function retryJob(req: Request, res: Response) {
  const jobId = req.params.id as string;
  const result = await fileService.retryFailedJob(req.tenant!.id, jobId);
  return sendSuccess(res, result);
}
