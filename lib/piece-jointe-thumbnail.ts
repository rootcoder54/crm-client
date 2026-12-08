import sharp from "sharp";

// Only send re-encoded raster pixels to the browser, even for a renamed upload.
export async function makeAttachmentThumbnail(bytes: Uint8Array) {
  const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = data.toString("ascii", 0, 6);
  const raster = data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))
    || (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)
    || signature === "GIF87a" || signature === "GIF89a"
    || (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP");
  if (!raster) return null;

  try {
    return await sharp(data, { limitInputPixels: 40_000_000 })
      .rotate().resize({ width: 480, height: 280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 }).toBuffer();
  } catch {
    return null;
  }
}
