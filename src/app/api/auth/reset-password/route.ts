import { NextRequest } from "next/server";
import { verifyResetToken, consumeResetToken } from "@/lib/password-reset";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const result = verifyResetToken(token);
  if (!result.valid) {
    return Response.json(
      { valid: false, error: result.error },
      { status: 400 }
    );
  }
  return Response.json({
    valid: true,
    email: result.email,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const result = consumeResetToken(token);
    if (!result.valid) {
      return Response.json(
        { valid: false, error: result.error },
        { status: 400 }
      );
    }
    return Response.json({
      valid: true,
      email: result.email,
    });
  } catch {
    return Response.json(
      { valid: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
