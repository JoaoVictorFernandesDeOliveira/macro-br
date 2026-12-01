CREATE TYPE "public"."daily_routine" AS ENUM('mostly_sitting', 'on_feet_part', 'very_active');--> statement-breakpoint
CREATE TYPE "public"."food_source" AS ENUM('taco', 'tbca', 'usda', 'open_food_facts', 'user');--> statement-breakpoint
CREATE TYPE "public"."goal" AS ENUM('lose_fat', 'gain_muscle', 'recomposition', 'maintain');--> statement-breakpoint
CREATE TYPE "public"."health_condition" AS ENUM('pregnancy_or_breastfeeding', 'diabetes', 'kidney_disease', 'eating_disorder_history');--> statement-breakpoint
CREATE TYPE "public"."meal_status" AS ENUM('eaten', 'planned');--> statement-breakpoint
CREATE TYPE "public"."meal_type" AS ENUM('breakfast', 'lunch', 'afternoon_snack', 'dinner', 'snack');--> statement-breakpoint
CREATE TYPE "public"."preparation" AS ENUM('raw', 'cooked', 'grilled', 'roasted', 'fried', 'air_fryer', 'with_oil', 'with_butter');--> statement-breakpoint
CREATE TYPE "public"."sex" AS ENUM('male', 'female');--> statement-breakpoint
CREATE TYPE "public"."target_metric" AS ENUM('bmr_kcal', 'energy_kcal', 'protein_g', 'weekly_loss_kg');--> statement-breakpoint
CREATE TYPE "public"."target_set_by" AS ENUM('doctor', 'nutritionist');--> statement-breakpoint
CREATE TYPE "public"."theme" AS ENUM('system', 'light', 'dark');--> statement-breakpoint
CREATE TYPE "public"."training_type" AS ENUM('resistance', 'cardio', 'sport');--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"terms_version" text NOT NULL,
	"accepted_terms" boolean NOT NULL,
	"accepted_health_data" boolean NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "consents_both_accepted" CHECK ("consents"."accepted_terms" and "consents"."accepted_health_data")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"theme" "theme" DEFAULT 'system' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "assessment_trainings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assessment_id" uuid NOT NULL,
	"type" "training_type" NOT NULL,
	"times_per_week" integer NOT NULL,
	"avg_minutes" integer NOT NULL,
	CONSTRAINT "assessment_trainings_one_per_type" UNIQUE("assessment_id","type"),
	CONSTRAINT "assessment_trainings_times" CHECK ("assessment_trainings"."times_per_week" between 1 and 14),
	CONSTRAINT "assessment_trainings_minutes" CHECK ("assessment_trainings"."avg_minutes" between 15 and 240)
);
--> statement-breakpoint
CREATE TABLE "assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sex" "sex" NOT NULL,
	"age_years" integer NOT NULL,
	"weight_kg" numeric(5, 2) NOT NULL,
	"height_cm" numeric(5, 1) NOT NULL,
	"goal" "goal" NOT NULL,
	"daily_routine" "daily_routine" NOT NULL,
	"body_fat_percent" numeric(4, 1),
	"waist_cm" numeric(5, 1),
	"health_conditions" "health_condition"[] DEFAULT '{}' NOT NULL,
	CONSTRAINT "assessments_min_age" CHECK ("assessments"."age_years" >= 18),
	CONSTRAINT "assessments_weight" CHECK ("assessments"."weight_kg" between 30 and 400),
	CONSTRAINT "assessments_height" CHECK ("assessments"."height_cm" between 100 and 250)
);
--> statement-breakpoint
CREATE TABLE "professional_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"set_by" "target_set_by" NOT NULL,
	"kcal_per_day" integer,
	"protein_grams_per_day" numeric(5, 1),
	"water_liters_per_day" numeric(4, 2),
	"show_calories" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assessment_id" uuid NOT NULL,
	"metric" "target_metric" NOT NULL,
	"min" numeric(8, 2) NOT NULL,
	"avg" numeric(8, 2) NOT NULL,
	"max" numeric(8, 2) NOT NULL,
	"rule_id" text NOT NULL,
	"rule_version" integer NOT NULL,
	"valid_from" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "targets_range" CHECK ("targets"."min" <= "targets"."avg" and "targets"."avg" <= "targets"."max"),
	CONSTRAINT "targets_rule_version" CHECK ("targets"."rule_version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "foods" (
	"id" text PRIMARY KEY NOT NULL,
	"source" "food_source" NOT NULL,
	"name" text NOT NULL,
	"owner_user_id" uuid,
	"kcal_per_100g" numeric(6, 1) NOT NULL,
	"kcal_per_100g_min" numeric(6, 1),
	"kcal_per_100g_max" numeric(6, 1),
	"protein_per_100g" numeric(5, 2) NOT NULL,
	CONSTRAINT "foods_user_owner" CHECK (("foods"."source" = 'user') = ("foods"."owner_user_id" is not null)),
	CONSTRAINT "foods_values" CHECK ("foods"."kcal_per_100g" >= 0 and "foods"."protein_per_100g" >= 0)
);
--> statement-breakpoint
CREATE TABLE "meal_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_id" uuid NOT NULL,
	"food_id" text NOT NULL,
	"quantity_grams" numeric(6, 1) NOT NULL,
	"preparation" "preparation",
	CONSTRAINT "meal_items_quantity" CHECK ("meal_items"."quantity_grams" > 0 and "meal_items"."quantity_grams" <= 5000)
);
--> statement-breakpoint
CREATE TABLE "meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"type" "meal_type" NOT NULL,
	"status" "meal_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "measurement_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"waist_cm" numeric(5, 1),
	"hip_cm" numeric(5, 1),
	"arm_cm" numeric(5, 1),
	"thigh_cm" numeric(5, 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "measurement_entries_at_least_one" CHECK (coalesce("measurement_entries"."waist_cm", "measurement_entries"."hip_cm", "measurement_entries"."arm_cm", "measurement_entries"."thigh_cm") is not null)
);
--> statement-breakpoint
CREATE TABLE "water_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"milliliters" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "water_entries_ml" CHECK ("water_entries"."milliliters" between 50 and 3000)
);
--> statement-breakpoint
CREATE TABLE "weight_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"weight_kg" numeric(5, 2) NOT NULL,
	"fasting" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weight_entries_weight" CHECK ("weight_entries"."weight_kg" between 30 and 400)
);
--> statement-breakpoint
CREATE TABLE "workout_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"type" "training_type" NOT NULL,
	"minutes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_entries_minutes" CHECK ("workout_entries"."minutes" between 1 and 600)
);
--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_trainings" ADD CONSTRAINT "assessment_trainings_assessment_id_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional_targets" ADD CONSTRAINT "professional_targets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "targets" ADD CONSTRAINT "targets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "targets" ADD CONSTRAINT "targets_assessment_id_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "foods" ADD CONSTRAINT "foods_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_items" ADD CONSTRAINT "meal_items_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_items" ADD CONSTRAINT "meal_items_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurement_entries" ADD CONSTRAINT "measurement_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "water_entries" ADD CONSTRAINT "water_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weight_entries" ADD CONSTRAINT "weight_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_entries" ADD CONSTRAINT "workout_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "consents_user_idx" ON "consents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "assessments_user_idx" ON "assessments" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "professional_targets_user_idx" ON "professional_targets" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "targets_user_metric_idx" ON "targets" USING btree ("user_id","metric","valid_from");--> statement-breakpoint
CREATE INDEX "foods_name_idx" ON "foods" USING btree ("name");--> statement-breakpoint
CREATE INDEX "meal_items_meal_idx" ON "meal_items" USING btree ("meal_id");--> statement-breakpoint
CREATE INDEX "meals_user_date_idx" ON "meals" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "measurement_entries_user_date_idx" ON "measurement_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "water_entries_user_date_idx" ON "water_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "weight_entries_user_date_idx" ON "weight_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "workout_entries_user_date_idx" ON "workout_entries" USING btree ("user_id","date");