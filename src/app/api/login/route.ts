import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_MAX_AGE,
  AUTH_COOKIE_NAME,
  generateAuthToken,
  getPassword,
  timingSafeEqual,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  const password = getPassword();
  if (!password) {
    return NextResponse.json({ error: "未设置 PASSWORD 环境变量，无需登录" }, { status: 400 });
  }

  let input = "";
  try {
    const body = await request.json();
    if (typeof body?.password === "string") input = body.password;
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const [inputToken, expectedToken] = await Promise.all([
    generateAuthToken(input),
    generateAuthToken(password),
  ]);
  if (!timingSafeEqual(inputToken, expectedToken)) {
    return NextResponse.json({ error: "密码错误" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: inputToken,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: AUTH_COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}
