-- AlterTable: optional durable checkpoint pointer for long-running WM instances (W1 / WM spec §12.2).
ALTER TABLE "askable_wm_instances" ADD COLUMN "checkpointRef" TEXT,
ADD COLUMN "checkpointUpdatedAt" TIMESTAMP(3);
