import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN IF NOT EXISTS "builder_composition" jsonb;
  ALTER TABLE "_pages_v" ADD COLUMN IF NOT EXISTS "version_builder_composition" jsonb;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN IF EXISTS "builder_composition";
  ALTER TABLE "_pages_v" DROP COLUMN IF EXISTS "version_builder_composition";`)
}
