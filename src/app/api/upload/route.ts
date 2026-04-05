import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import type { UploadUrlResponse } from "@/types";

const s3 = new S3Client({
  region:      process.env.AWS_REGION ?? "ap-south-1",
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.S3_BUCKET_NAME!;

export async function POST(req: NextRequest): Promise<NextResponse<UploadUrlResponse>> {
  try {
    const { contentType, extension } = await req.json() as { contentType: string; extension: string };

    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ success: false, error: "Only image uploads are supported." }, { status: 400 });
    }

    const key       = `curiostack/images/${randomUUID()}.${extension}`;
    const command   = new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         key,
      ContentType: contentType,
    });

    // Presigned URL expires in 5 minutes — plenty of time for upload
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return NextResponse.json({ success: true, uploadUrl, key });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate upload URL.";
    console.error("[/api/upload]", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
