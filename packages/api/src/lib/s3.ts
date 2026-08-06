import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "@personal-finance/env/server";
import { pipeline } from "stream/promises";

function getS3Client() {
  return new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: "us-east-1",
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY || "",
      secretAccessKey: env.S3_SECRET_KEY || "",
    },
    forcePathStyle: true,
  });
}

export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  userId: string,
  contentType?: string
): Promise<{ url: string; key: string }> {
  const client = getS3Client();
  const bucket = env.S3_BUCKET_NAME || "proof-vault";
  
  const timestamp = Date.now();
  const key = `users/${userId}/proofs/${timestamp}-${fileName}`;
  
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: fileBuffer,
    ContentType: contentType || "application/octet-stream",
  });
  
  await client.send(command);
  
  const publicUrl = `${env.S3_PUBLIC_ENDPOINT}/${bucket}/${key}`;
  
  return { url: publicUrl, key };
}

export async function getFile(key: string): Promise<NodeJS.ReadableStream> {
  const client = getS3Client();
  const bucket = env.S3_BUCKET_NAME || "proof-vault";
  
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  
  const response = await client.send(command);
  
  if (!response.Body) {
    throw new Error("File not found");
  }
  
  return response.Body as NodeJS.ReadableStream;
}

export async function deleteFile(key: string): Promise<void> {
  const client = getS3Client();
  const bucket = env.S3_BUCKET_NAME || "proof-vault";
  
  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  
  await client.send(command);
}
