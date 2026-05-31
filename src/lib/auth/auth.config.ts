import type { NextAuthConfig } from "next-auth";
import type { RoleCode } from "@/lib/rbac/permissions";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      tenantId?: string;
      roles: RoleCode[];
      isPlatformAdmin: boolean;
    };
  }

  interface User {
    tenantId?: string;
    roles: RoleCode[];
    isPlatformAdmin: boolean;
  }
}

export const authConfig = {
  session: { strategy: "jwt" as const },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.tenantId = user.tenantId;
        token.roles = user.roles;
        token.isPlatformAdmin = user.isPlatformAdmin;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      session.user.tenantId = token.tenantId as string | undefined;
      session.user.roles = (token.roles as RoleCode[] | undefined) ?? [];
      session.user.isPlatformAdmin = Boolean(token.isPlatformAdmin);
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const pathname = nextUrl.pathname;
      const isLoggedIn = !!auth?.user;
      const isInvitePage = pathname.startsWith("/invite");
      const isAuthPage = pathname.startsWith("/login") || isInvitePage;
      const isPublic = isAuthPage || pathname.startsWith("/api/auth");

      if (!isLoggedIn && !isPublic) {
        return false;
      }

      if (isLoggedIn && pathname.startsWith("/login")) {
        const dest =
          auth?.user?.isPlatformAdmin && !auth?.user?.tenantId
            ? "/admin/tenants"
            : "/";
        return Response.redirect(new URL(dest, nextUrl));
      }

      if (
        isLoggedIn &&
        pathname === "/" &&
        auth?.user?.isPlatformAdmin &&
        !auth?.user?.tenantId
      ) {
        return Response.redirect(new URL("/admin/tenants", nextUrl));
      }

      if (pathname.startsWith("/admin") && !auth?.user?.isPlatformAdmin) {
        return Response.redirect(new URL("/", nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
