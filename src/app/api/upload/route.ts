import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { UTApi } from "uploadthing/server";
import { handleApiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireAuth } from "@/modules/auth/session";
import { ValidationError } from "@/modules/properties/service";
import { RateLimitError } from "@/modules/enquiries/service";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const rate = checkRateLimit(`upload:${user.id}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      throw new RateLimitError(rate.retryAfterSeconds);
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ValidationError("Please select an image file to upload");
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      throw new ValidationError("Only JPEG, PNG, and WebP images are allowed");
    }

    if (file.size > MAX_BYTES) {
      throw new ValidationError("Image must be 5 MB or smaller");
    }

    // Use UploadThing when UPLOADTHING_TOKEN is configured
    if (process.env.UPLOADTHING_TOKEN?.trim()) {
      const utapi = new UTApi({ token: process.env.UPLOADTHING_TOKEN.trim() });
      const uploaded = await utapi.uploadFiles(file);
      if (uploaded.error || !uploaded.data) {
        throw new Error(uploaded.error?.message || "UploadThing upload failed");
      }
      return NextResponse.json({
        url: uploaded.data.ufsUrl || uploaded.data.url,
        fileKey: uploaded.data.key,
        size: uploaded.data.size,
        mimeType: file.type,
      });
    }

    // Fallback to local validated storage when UPLOADTHING_TOKEN is not set
    const bytes = Buffer.from(await file.arrayBuffer());
    const fileKey = `${crypto.randomUUID()}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileKey), bytes);

    return NextResponse.json({
      url: `/uploads/${fileKey}`,
      fileKey,
      size: file.size,
      mimeType: file.type,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
