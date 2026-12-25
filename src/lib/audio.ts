/**
 * Browsers label recordings with their codec, such as "audio/webm;codecs=opus".
 * Sarvam only accepts the plain type, so the rest is dropped.
 */
export function audioUpload(mime: string): { type: string; name: string } {
  const type = mime.split(";")[0].trim().toLowerCase() || "audio/webm";
  return { type, name: `speech.${type.split("/")[1]}` };
}
