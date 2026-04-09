import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('content', 'designer', 'developer', 'admin');
  CREATE TYPE "public"."enum_builder_templates_type" AS ENUM('page', 'section');
  CREATE TABLE "builder_assets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"category" varchar,
  	"ast" jsonb NOT NULL,
  	"exposed_bindings" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "builder_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"type" "enum_builder_templates_type" NOT NULL,
  	"ast" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "domain_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event_type" varchar NOT NULL,
  	"event_data" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "design_tokens_colors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "design_tokens_spacing" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "design_tokens_radius" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "design_tokens_shadows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "design_tokens_typography" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"font_family" varchar NOT NULL,
  	"font_size" varchar NOT NULL,
  	"line_height" varchar NOT NULL,
  	"font_weight" varchar NOT NULL,
  	"tracking" varchar
  );
  
  CREATE TABLE "design_tokens" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users" ADD COLUMN "role" "enum_users_role" DEFAULT 'developer' NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "builder_assets_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "builder_templates_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "domain_events_id" integer;
  ALTER TABLE "design_tokens_colors" ADD CONSTRAINT "design_tokens_colors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."design_tokens"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "design_tokens_spacing" ADD CONSTRAINT "design_tokens_spacing_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."design_tokens"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "design_tokens_radius" ADD CONSTRAINT "design_tokens_radius_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."design_tokens"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "design_tokens_shadows" ADD CONSTRAINT "design_tokens_shadows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."design_tokens"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "design_tokens_typography" ADD CONSTRAINT "design_tokens_typography_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."design_tokens"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "builder_assets_slug_idx" ON "builder_assets" USING btree ("slug");
  CREATE INDEX "builder_assets_updated_at_idx" ON "builder_assets" USING btree ("updated_at");
  CREATE INDEX "builder_assets_created_at_idx" ON "builder_assets" USING btree ("created_at");
  CREATE UNIQUE INDEX "builder_templates_slug_idx" ON "builder_templates" USING btree ("slug");
  CREATE INDEX "builder_templates_updated_at_idx" ON "builder_templates" USING btree ("updated_at");
  CREATE INDEX "builder_templates_created_at_idx" ON "builder_templates" USING btree ("created_at");
  CREATE INDEX "domain_events_event_type_idx" ON "domain_events" USING btree ("event_type");
  CREATE INDEX "domain_events_updated_at_idx" ON "domain_events" USING btree ("updated_at");
  CREATE INDEX "domain_events_created_at_idx" ON "domain_events" USING btree ("created_at");
  CREATE INDEX "design_tokens_colors_order_idx" ON "design_tokens_colors" USING btree ("_order");
  CREATE INDEX "design_tokens_colors_parent_id_idx" ON "design_tokens_colors" USING btree ("_parent_id");
  CREATE INDEX "design_tokens_spacing_order_idx" ON "design_tokens_spacing" USING btree ("_order");
  CREATE INDEX "design_tokens_spacing_parent_id_idx" ON "design_tokens_spacing" USING btree ("_parent_id");
  CREATE INDEX "design_tokens_radius_order_idx" ON "design_tokens_radius" USING btree ("_order");
  CREATE INDEX "design_tokens_radius_parent_id_idx" ON "design_tokens_radius" USING btree ("_parent_id");
  CREATE INDEX "design_tokens_shadows_order_idx" ON "design_tokens_shadows" USING btree ("_order");
  CREATE INDEX "design_tokens_shadows_parent_id_idx" ON "design_tokens_shadows" USING btree ("_parent_id");
  CREATE INDEX "design_tokens_typography_order_idx" ON "design_tokens_typography" USING btree ("_order");
  CREATE INDEX "design_tokens_typography_parent_id_idx" ON "design_tokens_typography" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_builder_assets_fk" FOREIGN KEY ("builder_assets_id") REFERENCES "public"."builder_assets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_builder_templates_fk" FOREIGN KEY ("builder_templates_id") REFERENCES "public"."builder_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_domain_events_fk" FOREIGN KEY ("domain_events_id") REFERENCES "public"."domain_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_builder_assets_id_idx" ON "payload_locked_documents_rels" USING btree ("builder_assets_id");
  CREATE INDEX "payload_locked_documents_rels_builder_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("builder_templates_id");
  CREATE INDEX "payload_locked_documents_rels_domain_events_id_idx" ON "payload_locked_documents_rels" USING btree ("domain_events_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "builder_assets" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "builder_templates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "domain_events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens_colors" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens_spacing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens_radius" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens_shadows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens_typography" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "design_tokens" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "builder_assets" CASCADE;
  DROP TABLE "builder_templates" CASCADE;
  DROP TABLE "domain_events" CASCADE;
  DROP TABLE "design_tokens_colors" CASCADE;
  DROP TABLE "design_tokens_spacing" CASCADE;
  DROP TABLE "design_tokens_radius" CASCADE;
  DROP TABLE "design_tokens_shadows" CASCADE;
  DROP TABLE "design_tokens_typography" CASCADE;
  DROP TABLE "design_tokens" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_builder_assets_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_builder_templates_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_domain_events_fk";
  
  DROP INDEX "payload_locked_documents_rels_builder_assets_id_idx";
  DROP INDEX "payload_locked_documents_rels_builder_templates_id_idx";
  DROP INDEX "payload_locked_documents_rels_domain_events_id_idx";
  ALTER TABLE "users" DROP COLUMN "role";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "builder_assets_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "builder_templates_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "domain_events_id";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_builder_templates_type";`)
}
