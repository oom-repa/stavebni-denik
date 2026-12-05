import { auth } from "@/lib/auth";

export function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return auth().handler().GET(request, context);
}

export function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return auth().handler().POST(request, context);
}
