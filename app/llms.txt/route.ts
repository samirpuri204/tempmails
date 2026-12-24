import { llmsIndex, llmsHeaders } from "@/lib/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET(): Promise<Response> {
  return new Response(await llmsIndex(), llmsHeaders());
}
