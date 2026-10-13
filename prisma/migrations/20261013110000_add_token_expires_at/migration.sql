-- AlterTable: Add tokenExpiresAt to EmailIntegration for OAuth token lifecycle tracking
ALTER TABLE "EmailIntegration" ADD COLUMN "tokenExpiresAt" TIMESTAMP(3);
