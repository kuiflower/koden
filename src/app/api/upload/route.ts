import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { writeUploadFile } from "@/lib/persistent-store";
import { toPublicUploadUrl } from "@/lib/paths";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function resolveMime(file: File) {
  if (ALLOWED.has(file.type)) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext && EXT_MIME[ext]) return EXT_MIME[ext];
  return null;
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") || "");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请选择图片" }, { status: 400 });
    }
    const mime = resolveMime(file);
    if (!mime) {
      return NextResponse.json({ error: "仅支持 JPG / PNG / WEBP / GIF" }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "原图不可超过 8MB" }, { status: 400 });
    }

    const maxEdge = purpose === "banner" ? 2400 : 1600;
    const input = Buffer.from(await file.arrayBuffer());
    let output: Buffer = input;
    let outExt = MIME_EXT[mime] || "jpg";
    let outMime = mime;
    try {
      // 动态导入：sharp 在部分 serverless 环境可能缺少 libvips，失败时降级直接保存原图
      const { default: sharp } = await import("sharp");
      output = await sharp(input, { animated: false })
        .rotate()
        .resize(maxEdge, maxEdge, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: purpose === "banner" ? 88 : 86, mozjpeg: true })
        .toBuffer();
      outExt = "jpg";
      outMime = "image/jpeg";
    } catch (err) {
      console.warn("[upload] sharp unavailable, storing original image:", err);
    }

    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${outExt}`;
    await writeUploadFile(filename, output, outMime);
    return NextResponse.json({ url: toPublicUploadUrl(filename) });
  } catch (err) {
    console.error("[upload]", err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : "图片保存失败，请稍后重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
