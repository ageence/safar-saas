UPDATE "User" SET "role" = 'AGENCY_ADMIN' WHERE "role"::text = 'ADMIN';
UPDATE "User" SET "role" = 'EMPLOYEE' WHERE "role"::text = 'STAFF';
UPDATE "User" SET "role" = 'EMPLOYEE' WHERE "role"::text NOT IN ('SUPER_ADMIN', 'AGENCY_ADMIN', 'EMPLOYEE');
UPDATE "User" SET "role" = 'AGENCY_ADMIN' WHERE LOWER("email") = 'admin@safar.dz';

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role" USING ("role"::text::"Role");
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'EMPLOYEE'::"Role";