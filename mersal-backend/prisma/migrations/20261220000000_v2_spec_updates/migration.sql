-- AlterEnum
BEGIN;
CREATE TYPE "SubscriptionPlan_new" AS ENUM ('monthly');
ALTER TABLE "public"."courier_profiles" ALTER COLUMN "subscription_plan" DROP DEFAULT;
ALTER TABLE "courier_profiles" ALTER COLUMN "subscription_plan" TYPE "SubscriptionPlan_new" USING ("subscription_plan"::text::"SubscriptionPlan_new");
ALTER TYPE "SubscriptionPlan" RENAME TO "SubscriptionPlan_old";
ALTER TYPE "SubscriptionPlan_new" RENAME TO "SubscriptionPlan";
DROP TYPE "public"."SubscriptionPlan_old";
ALTER TABLE "courier_profiles" ALTER COLUMN "subscription_plan" SET DEFAULT 'monthly';
COMMIT;

-- AlterTable
ALTER TABLE "courier_profiles" DROP COLUMN "license_url",
ADD COLUMN     "subscription_starts_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "dropoff_latitude" DOUBLE PRECISION,
ADD COLUMN     "dropoff_longitude" DOUBLE PRECISION,
ADD COLUMN     "pickup_latitude" DOUBLE PRECISION,
ADD COLUMN     "pickup_longitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatar_url" TEXT;

-- CreateTable
CREATE TABLE "pricing_configs" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "small_fare_syp" DECIMAL(14,0) NOT NULL DEFAULT 25000,
    "medium_fare_syp" DECIMAL(14,0) NOT NULL DEFAULT 35000,
    "large_fare_syp" DECIMAL(14,0) NOT NULL DEFAULT 50000,
    "fragile_fee_syp" DECIMAL(14,0) NOT NULL DEFAULT 5000,
    "per_km_fee_syp" DECIMAL(14,0) NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pricing_configs_pkey" PRIMARY KEY ("id")
);

