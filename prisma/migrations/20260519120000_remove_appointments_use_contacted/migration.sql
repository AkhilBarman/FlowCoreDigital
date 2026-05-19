-- Migrate legacy appointment status and metrics to contacted
UPDATE "Lead" SET "status" = 'CONTACTED' WHERE "status" = 'APPOINTMENT_BOOKED';

ALTER TABLE "Report" RENAME COLUMN "appointmentsBooked" TO "contactedLeads";

ALTER TABLE "Lead" DROP COLUMN "appointmentBooked";

CREATE TYPE "LeadStatus_new" AS ENUM ('NEW_LEAD', 'CONTACTED', 'JOINED', 'NOT_INTERESTED', 'FOLLOW_UP_PENDING');

ALTER TABLE "Lead" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Lead" ALTER COLUMN "status" TYPE "LeadStatus_new" USING ("status"::text::"LeadStatus_new");
ALTER TABLE "Lead" ALTER COLUMN "status" SET DEFAULT 'NEW_LEAD'::"LeadStatus_new";

DROP TYPE "LeadStatus";
ALTER TYPE "LeadStatus_new" RENAME TO "LeadStatus";
