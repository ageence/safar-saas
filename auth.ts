import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { evaluateAgencyLicense } from "@/lib/agency-license-meta";
import { isAdminRole } from "@/lib/modules-registry";
import { getUserMeta, upsertUserMeta } from "@/lib/user-meta";
import { logActivity } from "@/lib/audit-log";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret:
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "safar-pro-agency-secret-2026",
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "AgencyCredentials",
      credentials: {
        email: { label: "Identifiant ou Email", type: "text" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        try {
          const identifier = String(credentials?.email || "")
            .trim()
            .toLowerCase();
          const password = String(credentials?.password || "");
          if (!identifier || !password) return null;

          const user = await prisma.user.findFirst({
            where: {
              email: { equals: identifier, mode: "insensitive" },
            },
            include: { agency: true },
          });

          if (!user) return null;

          let isValid = false;
          if (
            user.password.startsWith("$2a$") ||
            user.password.startsWith("$2b$")
          ) {
            isValid = await bcrypt.compare(password, user.password);
          } else {
            isValid = user.password === password;
          }

          if (!isValid) return null;

          const meta = user.agencyId
            ? await getUserMeta(user.agencyId, user.id)
            : null;

          if (meta && meta.isActive === false) {
            return { id: "ERR_DISABLED", email: "ERR_DISABLED" } as any;
          }

          // Contrôle automatique de l'abonnement (suspension / expiration)
          if (String(user.role) !== "SUPER_ADMIN" && user.agency) {
            const license = evaluateAgencyLicense(user.agency);
            if (license.isSuspended) {
              return { id: "ERR_SUSPENDED", email: "ERR_SUSPENDED" } as any;
            }
            if (license.isExpired) {
              return { id: "ERR_EXPIRED", email: "ERR_EXPIRED" } as any;
            }
          }

          const nowIso = new Date().toISOString();
          if (user.agencyId) {
            try {
              await upsertUserMeta(user.agencyId, user.id, (current) => ({
                ...current,
                lastLoginAt: nowIso,
                lastSeenAt: nowIso,
              }));
            } catch {
              // non bloquant
            }

            await logActivity({
              action: "LOGIN",
              module: "Connexion",
              targetLabel: `${user.name} s'est connecté`,
              details: `Identifiant : ${user.email}`,
              link: "/dashboard/equipe",
              overrideActor: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: String(user.role),
                agencyId: user.agencyId,
              },
            });
          }

          const resolvedPerms = isAdminRole(String(user.role))
            ? ["*"]
            : meta?.permissions || [];

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            agencyId: user.agencyId,
            permissions: resolvedPerms,
          } as any;
        } catch (err) {
          console.error("Login authorize error:", err);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      const uid = (user as any)?.id;
      if (uid === "ERR_SUSPENDED") return "/login?error=SUSPENDED&code=SUSPENDED";
      if (uid === "ERR_EXPIRED") return "/login?error=EXPIRED&code=EXPIRED";
      if (uid === "ERR_DISABLED") return "/login?error=DISABLED&code=DISABLED";
      return true;
    },
    async jwt({ token, user }) {
      const uid = (user as any)?.id;
      if (
        user &&
        uid !== "ERR_SUSPENDED" &&
        uid !== "ERR_EXPIRED" &&
        uid !== "ERR_DISABLED"
      ) {
        token.id = uid;
        token.role = (user as any).role;
        token.agencyId = (user as any).agencyId;
        token.permissions = (user as any).permissions || [];
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).agencyId = token.agencyId;
        (session.user as any).permissions = token.permissions || [];
      }
      return session;
    },
  },
});