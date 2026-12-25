import { expect, test } from "vitest";
import { audioUpload } from "../src/lib/audio";

test.each([
  ["audio/webm;codecs=opus", "audio/webm", "speech.webm"],
  ["audio/mp4; codecs=mp4a.40.2", "audio/mp4", "speech.mp4"],
  ["audio/wav", "audio/wav", "speech.wav"],
  ["", "audio/webm", "speech.webm"],
])("%s is sent as %s", (mime, type, name) => expect(audioUpload(mime)).toEqual({ type, name }));
