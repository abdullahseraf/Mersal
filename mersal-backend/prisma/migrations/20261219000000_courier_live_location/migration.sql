-- AlterTable
ALTER TABLE "courier_profiles" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "location_updated_at" TIMESTAMPTZ(3),
ADD COLUMN     "longitude" DOUBLE PRECISION;

