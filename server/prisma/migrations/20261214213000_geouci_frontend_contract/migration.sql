-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('positive', 'negative');

-- AlterEnum
BEGIN;
CREATE TYPE "LocationRequestStatus_new" AS ENUM ('pending', 'approved', 'rejected');
ALTER TABLE "public"."locations_requests" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "locations_requests" ALTER COLUMN "status" TYPE "LocationRequestStatus_new" USING ("status"::text::"LocationRequestStatus_new");
ALTER TYPE "LocationRequestStatus" RENAME TO "LocationRequestStatus_old";
ALTER TYPE "LocationRequestStatus_new" RENAME TO "LocationRequestStatus";
DROP TYPE "public"."LocationRequestStatus_old";
ALTER TABLE "locations_requests" ALTER COLUMN "status" SET DEFAULT 'pending';
COMMIT;

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_event_id_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_user_id_fkey";

-- DropForeignKey
ALTER TABLE "complaints" DROP CONSTRAINT "complaints_event_id_fkey";

-- DropForeignKey
ALTER TABLE "complaints" DROP CONSTRAINT "complaints_user_id_fkey";

-- DropForeignKey
ALTER TABLE "reactions" DROP CONSTRAINT "reactions_event_id_fkey";

-- DropForeignKey
ALTER TABLE "reactions" DROP CONSTRAINT "reactions_user_id_fkey";

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#6b7280',
ADD COLUMN     "icon" TEXT NOT NULL DEFAULT 'pin';

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "ignored" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "art" TEXT NOT NULL DEFAULT 'festival',
ADD COLUMN     "career" TEXT NOT NULL DEFAULT 'Todas las carreras',
ADD COLUMN     "faculty" TEXT NOT NULL DEFAULT 'Todas las facultades',
ADD COLUMN     "latitude" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "longitude" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "negative" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "organizer" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "place" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "positive" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "visits" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "its_official" SET DEFAULT false,
ALTER COLUMN "outstanding" SET DEFAULT false;

-- AlterTable
ALTER TABLE "locations" ADD COLUMN     "address" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "art" TEXT NOT NULL DEFAULT 'faculty',
ADD COLUMN     "hours" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "visits" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "locations_requests" ADD COLUMN     "map_id" UUID NOT NULL,
ADD COLUMN     "response" TEXT;

-- AlterTable
ALTER TABLE "reactions" DROP COLUMN "validated",
ADD COLUMN     "type" "ReactionType" NOT NULL DEFAULT 'positive';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "faculty" TEXT NOT NULL DEFAULT '';

-- AddForeignKey
ALTER TABLE "locations_requests" ADD CONSTRAINT "locations_requests_map_id_fkey" FOREIGN KEY ("map_id") REFERENCES "maps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
