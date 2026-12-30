# Fix B needs one small database change (a nullable column)

1. Tell your teammates you are about to change the schema (only the schema owner does this).
2. In `prisma/schema.prisma`, inside `model MaintenanceVisit`, add this line after `recommendations`:

       technicianHiddenAt DateTime? // the technician removed this completed visit from their own Logs

3. Then, exactly as in your schema doc (section 11):

       npx prisma format
       npx prisma validate
       npx prisma migrate dev --name add-technician-hidden-at
       npx prisma generate

   The migration is one line, `ALTER TABLE "MaintenanceVisit" ADD COLUMN "technicianHiddenAt" TIMESTAMP(3);`.
   The column is nullable, so no existing row changes.
4. Commit `schema.prisma` and the new `prisma/migrations/...add-technician-hidden-at` folder TOGETHER.
5. Teammates: git pull, npm install, npx prisma generate.
6. Production: run `npx prisma migrate deploy` against the production branch BEFORE merging this pull request
   (docs/deployment.md). Production is still being set up, so it will simply be one more migration in the list.

Visits that were already "removed" in your dev database before this fix are CANCELED rows. They are test data;
you can ignore them or delete them in Neon.
