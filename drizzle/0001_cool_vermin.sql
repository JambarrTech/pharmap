CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "otp_codes" ADD COLUMN "salt" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "otp_codes" ALTER COLUMN "salt" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_publications" ADD CONSTRAINT "duty_publications_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_schedule" ADD CONSTRAINT "duty_schedule_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_color1_hex" CHECK ("announcements"."color1" ~ '^#[0-9a-fA-F]{6}$');--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_color2_hex" CHECK ("announcements"."color2" ~ '^#[0-9a-fA-F]{6}$');--> statement-breakpoint
ALTER TABLE "duty_publications" ADD CONSTRAINT "duty_publications_period" CHECK ("duty_publications"."period_start" <= "duty_publications"."period_end");--> statement-breakpoint
ALTER TABLE "place_hours" ADD CONSTRAINT "place_hours_day_range" CHECK ("place_hours"."day" BETWEEN 0 AND 6);--> statement-breakpoint
ALTER TABLE "place_hours" ADD CONSTRAINT "place_hours_open_range" CHECK ("place_hours"."open_hour" IS NULL OR "place_hours"."open_hour" BETWEEN 0 AND 23);--> statement-breakpoint
ALTER TABLE "place_hours" ADD CONSTRAINT "place_hours_close_range" CHECK ("place_hours"."close_hour" IS NULL OR "place_hours"."close_hour" BETWEEN 0 AND 24);--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_map_x_range" CHECK ("places"."map_x" BETWEEN 0 AND 100);--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_map_y_range" CHECK ("places"."map_y" BETWEEN 0 AND 100);--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_distance_nonneg" CHECK ("places"."distance_m" >= 0);