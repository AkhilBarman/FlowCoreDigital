-- Single outbound S1 automation webhook per organization (replaces Make new/stop pair).
ALTER TABLE "Organization" RENAME COLUMN "makeWebhookUrl" TO "s1AutomationWebhookUrl";
ALTER TABLE "Organization" DROP COLUMN "makeStopWebhookUrl";
