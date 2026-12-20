CREATE TABLE "student_maze" (
	"student_id" uuid NOT NULL,
	"set_id" uuid NOT NULL,
	"seed" integer NOT NULL,
	"world" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student_maze" ADD CONSTRAINT "student_maze_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_maze" ADD CONSTRAINT "student_maze_set_id_task_set_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."task_set"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "student_maze_uq" ON "student_maze" USING btree ("student_id","set_id");
--> statement-breakpoint
UPDATE "trophy" SET "set_id" = "run"."set_id" FROM "run" WHERE "run"."id" = "trophy"."run_id";
