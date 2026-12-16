-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('open', 'resolved');

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "admin_note" TEXT,
ADD COLUMN     "resolved_at" TIMESTAMPTZ(3),
ADD COLUMN     "status" "ComplaintStatus" NOT NULL DEFAULT 'open';

-- AlterTable
ALTER TABLE "courier_profiles" ADD COLUMN     "id_back_url" TEXT,
ADD COLUMN     "id_front_url" TEXT,
ADD COLUMN     "license_url" TEXT,
ADD COLUMN     "national_id" TEXT,
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMPTZ(3),
ADD COLUMN     "vehicle_photo_url" TEXT;

-- CreateIndex
CREATE INDEX "complaints_status_created_at_idx" ON "complaints"("status", "created_at" DESC);

