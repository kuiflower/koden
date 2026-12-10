import { NextResponse } from "next/server";
import { readUploadFile } from "@/lib/persistent-store";

type Ctx = { params: Promise<{ filename: string }> };

const EXT_CONTENT_TYPE: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(_request: Request, context: Ctx) {
  const { filename } = await context.params;
  if (!/^[\w.-]+$/.test(filename)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const data = await readUploadFile(filename);
  if (!data) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const contentType = EXT_CONTENT_TYPE[ext] || "application/octet-stream";
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
