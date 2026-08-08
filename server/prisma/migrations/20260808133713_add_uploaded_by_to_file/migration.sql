/*
  Warnings:

  - Added the required column `uploaded_by_id` to the `files` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "files" ADD COLUMN     "uploaded_by_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "files_tenant_id_uploaded_by_id_idx" ON "files"("tenant_id", "uploaded_by_id");

-- CreateIndex
CREATE INDEX "files_tenant_id_mime_type_idx" ON "files"("tenant_id", "mime_type");

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
