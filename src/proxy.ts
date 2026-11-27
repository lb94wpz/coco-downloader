import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  generateAuthToken,
  getPassword,
  timingSafeEqual,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  // 未设置 PASSWORD 环境变量时不启用鉴权
  const password = getPassword();
  if (!password) return NextResponse.next();

  const { pathname } = request.nextUrl;

  // 登录接口放行
  if (pathname === "/api/login") return NextResponse.next();

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const expectedToken = await generateAuthToken(password);
  const authenticated = timingSafeEqual(token ?? "", expectedToken);

  // 已登录访问登录页时跳回首页
  if (pathname === "/login") {
    if (authenticated) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (authenticated) return NextResponse.next();

  if (pathname.startsWith("/api")) {
    return NextResponse.json({ error: "未登录或登录已过期，请重新登录" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("from", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    // 排除静态资源
    "/((?!_next/static|_next/image|favicon.ico|logo.svg|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt)$).*)",
  ],
};
