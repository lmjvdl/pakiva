import "server-only";
import path from "node:path";

import sharp from "sharp";

/** Where the empty screen of the frames in public/og sits (see scripts/og/template.mjs). */
const PHOTO = { left: 82, top: 95, size: 440 };

export type OgFrame = "frame-product" | "frame-article";

/** Put a picture, whole and centred, on a brand frame: always a 1200x630 JPEG, whatever the size and format of the source. */
export async function composeOgImage(frame: OgFrame, picture: ArrayBuffer): Promise<Buffer> {
  const photo = await sharp(picture)
    .rotate()
    .resize(PHOTO.size, PHOTO.size, { fit: "contain", background: "transparent" })
    .png()
    .toBuffer();
  return sharp(path.join(process.cwd(), "public", "og", `${frame}.jpg`))
    .composite([{ input: photo, left: PHOTO.left, top: PHOTO.top }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}
