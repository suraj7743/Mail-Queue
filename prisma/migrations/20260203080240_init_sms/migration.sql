-- CreateEnum
CREATE TYPE "SmsStatus" AS ENUM ('QUEUED', 'SENDING', 'SENT', 'FAILED', 'SUCCESS');

-- CreateEnum
CREATE TYPE "SmsKind" AS ENUM ('OTP', 'TEXT');

-- CreateEnum
CREATE TYPE "SmsProvider" AS ENUM ('SPARROW');

-- CreateTable
CREATE TABLE "SmsBatch" (
    "id" SERIAL NOT NULL,
    "clientId" TEXT NOT NULL,
    "kind" "SmsKind" NOT NULL DEFAULT 'OTP',
    "purpose" TEXT NOT NULL,
    "template" TEXT,
    "requestId" TEXT,
    "totalRecipients" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SmsBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SmsMessage" (
    "id" SERIAL NOT NULL,
    "batchId" INTEGER,
    "clientId" TEXT NOT NULL,
    "toPhone" TEXT NOT NULL,
    "kind" "SmsKind" NOT NULL,
    "purpose" TEXT NOT NULL,
    "template" TEXT,
    "requestId" TEXT,
    "status" "SmsStatus" NOT NULL DEFAULT 'QUEUED',
    "provider" "SmsProvider" NOT NULL DEFAULT 'SPARROW',
    "providerMessageId" TEXT,
    "providerResponse" JSONB,
    "errorMessage" TEXT,
    "otpRef" UUID,
    "expiresAt" TIMESTAMP(3),
    "textPreview" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "queuedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "updateAt"

    CONSTRAINT "SmsMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SmsBatch_clientId_createdAt_idx" ON "SmsBatch"("clientId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ux_sms_batches_client_request" ON "SmsBatch"("clientId", "requestId");

-- CreateIndex
CREATE INDEX "SmsMessage_clientId_createdAt_idx" ON "SmsMessage"("clientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "SmsMessage_status_createdAt_idx" ON "SmsMessage"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "SmsMessage_batchId_idx" ON "SmsMessage"("batchId");

-- CreateIndex
CREATE INDEX "SmsMessage_toPhone_createdAt_idx" ON "SmsMessage"("toPhone", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ux_sms_messages_client_request" ON "SmsMessage"("clientId", "requestId");

-- AddForeignKey
ALTER TABLE "SmsMessage" ADD CONSTRAINT "SmsMessage_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "SmsBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
