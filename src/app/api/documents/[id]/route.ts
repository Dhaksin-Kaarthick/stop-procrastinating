import { bad, handle } from "@/lib/http";
import { getExtract, isMock } from "@/lib/sarvam";

export const GET = (_request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    if (!/^[\w-]{1,100}$/.test(id)) throw bad("That document wasn't found.");
    return { facts: await getExtract(id), mock: isMock };
  });
