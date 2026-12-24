import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "blog_autopilot" ADD COLUMN "generate_cover" boolean DEFAULT true;
  ALTER TABLE "blog_autopilot" ADD COLUMN "image_model" varchar DEFAULT 'google/gemini-nano-banana-3';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "blog_autopilot" DROP COLUMN "generate_cover";
  ALTER TABLE "blog_autopilot" DROP COLUMN "image_model";`)
}
