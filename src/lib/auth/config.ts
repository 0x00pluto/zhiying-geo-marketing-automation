import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { users, memberships } from "@/db/schema";
import { parseRoles } from "@/lib/rbac/permissions";
import { authConfig } from "./auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "邮箱", type: "email" },
        password: { label: "密码", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email as string;
        const password = credentials?.password as string;
        if (!email || !password) return null;

        const { db } = await import("@/db");
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (!user) return null;

        const valid = await compare(password, user.passwordHash);
        if (!valid) return null;

        let tenantId: string | undefined;
        let roles: ReturnType<typeof parseRoles> = [];

        if (user.isPlatformAdmin) {
          roles = ["PLATFORM_SUPER_ADMIN"];
        } else {
          const [membership] = await db
            .select()
            .from(memberships)
            .where(eq(memberships.userId, user.id))
            .limit(1);
          if (membership) {
            tenantId = membership.tenantId;
            roles = parseRoles(membership.roles);
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          tenantId,
          roles,
          isPlatformAdmin: user.isPlatformAdmin,
        };
      },
    }),
  ],
});
