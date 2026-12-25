import sharp from "sharp";
import type { Doc } from "./documents";

/** Draws a document as the JPEG photo that the app would upload. */
export async function render(doc: Doc): Promise<Buffer> {
  let page = sharp(await sharp(Buffer.from(doc.svg)).flatten({ background: "#fbfaf5" }).png().toBuffer());
  if (doc.tilt) page = page.rotate(doc.tilt, { background: "#6b5a48" });
  if (doc.look === "blurred") page = page.blur(2.2);
  if (doc.look === "small") page = page.resize({ width: 520 });
  return page.jpeg({ quality: doc.look === "small" ? 60 : 85 }).toBuffer();
}
