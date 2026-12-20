ALTER TABLE "assignment" ADD COLUMN "scenario" text DEFAULT 'race' NOT NULL;--> statement-breakpoint
ALTER TABLE "run" ADD COLUMN "scenario" text DEFAULT 'race' NOT NULL;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "alien_species" integer DEFAULT 20 NOT NULL;--> statement-breakpoint
ALTER TABLE "trophy" ADD COLUMN "set_id" uuid;--> statement-breakpoint
ALTER TABLE "trophy" ADD COLUMN "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "trophy" ADD CONSTRAINT "trophy_set_id_task_set_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."task_set"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trophy" ALTER COLUMN "kind" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trophy" ALTER COLUMN "kind" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "trophy" ALTER COLUMN "kind" SET NOT NULL;--> statement-breakpoint
