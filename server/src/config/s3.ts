import {
  S3Client,
  CreateBucketCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";
import config from "./db";

let s3Client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: config.aws.region,
      endpoint: config.aws.s3Endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
      },
    });
  }
  return s3Client;
}

/** Lazily create the bucket if it doesn't exist (LocalStack dev convenience). */
export async function ensureBucketExists(): Promise<void> {
  const client = getS3Client();
  const bucket = config.aws.s3BucketName;
  console.log("bucket: ", bucket);

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`S3 bucket "${bucket}" created.`);
  }
}

export default getS3Client;
