CREATE TYPE "clinic_appointment_status" AS ENUM('REQUESTED', 'PENDING_CONFIRMATION', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');--> statement-breakpoint
CREATE TYPE "clinic_enquiry_kind" AS ENUM('GENERAL', 'CLINIC', 'HOME_VISIT', 'ONLINE');--> statement-breakpoint
CREATE TYPE "clinic_enquiry_status" AS ENUM('NEW', 'CONTACTED', 'APPOINTMENT_REQUESTED', 'CLOSED');--> statement-breakpoint
CREATE TYPE "clinic_finance_kind" AS ENUM('PAYMENT', 'EXPENSE');--> statement-breakpoint
CREATE TYPE "clinic_language" AS ENUM('en', 'hi', 'mr');--> statement-breakpoint
CREATE TABLE "clinic_appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"enquiry_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"kind" "clinic_enquiry_kind" NOT NULL,
	"status" "clinic_appointment_status" NOT NULL,
	"notes" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clinic_appointment_dates" CHECK ("ends_at" > "starts_at")
);
--> statement-breakpoint
CREATE TABLE "clinic_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"actor_id" text NOT NULL,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clinic_content" (
	"slug" text,
	"language" "clinic_language",
	"title" text NOT NULL,
	"body" text NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	CONSTRAINT "clinic_content_pkey" PRIMARY KEY("slug","language")
);
--> statement-breakpoint
CREATE TABLE "clinic_enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"kind" "clinic_enquiry_kind" NOT NULL,
	"service" text NOT NULL,
	"language" "clinic_language" NOT NULL,
	"source" text NOT NULL,
	"status" "clinic_enquiry_status" DEFAULT 'NEW'::"clinic_enquiry_status" NOT NULL,
	"next_action" text DEFAULT '' NOT NULL,
	"follow_up_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clinic_finance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"kind" "clinic_finance_kind" NOT NULL,
	"amount_paise" integer NOT NULL,
	"description" text NOT NULL,
	"occurred_at" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clinic_positive_amount" CHECK ("amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "clinic_settings" (
	"id" integer PRIMARY KEY,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clinic_appointments" ADD CONSTRAINT "clinic_appointments_enquiry_id_clinic_enquiries_id_fkey" FOREIGN KEY ("enquiry_id") REFERENCES "clinic_enquiries"("id");