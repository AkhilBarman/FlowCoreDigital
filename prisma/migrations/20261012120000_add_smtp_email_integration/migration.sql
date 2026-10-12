-- AlterTable: Make OAuth tokens optional for non-Google SMTP integrations and add SMTP fields
ALTER TABLE "EmailIntegration" ALTER COLUMN "accessToken" DROP NOT NULL;
ALTER TABLE "EmailIntegration" ALTER COLUMN "refreshToken" DROP NOT NULL;
ALTER TABLE "EmailIntegration" ADD COLUMN "smtpHost" TEXT;
ALTER TABLE "EmailIntegration" ADD COLUMN "smtpPort" INTEGER;
ALTER TABLE "EmailIntegration" ADD COLUMN "smtpSecure" BOOLEAN;
ALTER TABLE "EmailIntegration" ADD COLUMN "smtpUser" TEXT;
ALTER TABLE "EmailIntegration" ADD COLUMN "encryptedPassword" TEXT;
ALTER TABLE "EmailIntegration" ADD COLUMN "passwordIv" TEXT;
ALTER TABLE "EmailIntegration" ADD COLUMN "passwordTag" TEXT;
ALTER TABLE "EmailIntegration" ADD COLUMN "lastVerifiedAt" TIMESTAMP(3);
