import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('fr');
  CREATE TYPE "public"."enum_categories_wave" AS ENUM('V1', 'V2', 'V3');
  CREATE TYPE "public"."enum_categories_seo_force_index" AS ENUM('auto', 'index', 'noindex');
  CREATE TYPE "public"."enum_sectors_seo_force_index" AS ENUM('auto', 'index', 'noindex');
  CREATE TYPE "public"."enum_providers_types" AS ENUM('msp', 'maintenance', 'cyber', 'cloud', 'telecom', 'integrator');
  CREATE TYPE "public"."enum_providers_service_area" AS ENUM('france', 'auvergne-rhone-alpes', 'bourgogne-franche-comte', 'bretagne', 'centre-val-de-loire', 'corse', 'grand-est', 'hauts-de-france', 'ile-de-france', 'normandie', 'nouvelle-aquitaine', 'occitanie', 'pays-de-la-loire', 'provence-alpes-cote-d-azur');
  CREATE TYPE "public"."enum_providers_client_size" AS ENUM('1-5', '6-20', '21-50', '51-200', '200+');
  CREATE TYPE "public"."enum_providers_projects_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_providers_projects_duration" AS ENUM('lt1', '1-3', '3-6', '6-12', 'gt12');
  CREATE TYPE "public"."enum_providers_languages" AS ENUM('fr', 'en', 'es', 'de', 'it', 'nl', 'pt', 'ar', 'zh', 'ja', 'ru');
  CREATE TYPE "public"."enum_providers_region" AS ENUM('auvergne-rhone-alpes', 'bourgogne-franche-comte', 'bretagne', 'centre-val-de-loire', 'corse', 'grand-est', 'hauts-de-france', 'ile-de-france', 'normandie', 'nouvelle-aquitaine', 'occitanie', 'pays-de-la-loire', 'provence-alpes-cote-d-azur');
  CREATE TYPE "public"."enum_providers_employees" AS ENUM('1-9', '10-49', '50-249', '250+');
  CREATE TYPE "public"."enum_providers_plan" AS ENUM('free', 'pro', 'premium', 'exclusive');
  CREATE TYPE "public"."enum_providers_status" AS ENUM('draft', 'published', 'hidden');
  CREATE TYPE "public"."enum_providers_seo_force_index" AS ENUM('auto', 'index', 'noindex');
  CREATE TYPE "public"."enum_reviews_status" AS ENUM('pending', 'published', 'rejected');
  CREATE TYPE "public"."enum_leads_project_needs" AS ENUM('support', 'backup', 'security', 'cloud', 'network', 'telephony');
  CREATE TYPE "public"."enum_leads_assignments_state" AS ENUM('preview', 'sent', 'viewed', 'contacted', 'quoted', 'declined');
  CREATE TYPE "public"."enum_leads_type" AS ENUM('quote', 'callback', 'question', 'upgrade');
  CREATE TYPE "public"."enum_leads_status" AS ENUM('new', 'to_call', 'qualified', 'sent', 'won', 'lost', 'spam');
  CREATE TYPE "public"."enum_leads_project_workstations" AS ENUM('1-5', '6-20', '21-50', '51-200', '200+');
  CREATE TYPE "public"."enum_leads_project_situation" AS ENUM('none', 'switch', 'internal');
  CREATE TYPE "public"."enum_leads_project_budget" AS ENUM('lt500', '500-1500', '1500-5000', 'gt5000', 'unknown');
  CREATE TYPE "public"."enum_leads_project_timeline" AS ENUM('urgent', '1-3m', 'later', 'research');
  CREATE TYPE "public"."enum_leads_follow_up_contacted" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_leads_tracking_trigger" AS ENUM('form', 'exit_quote', 'exit_site', 'profile');
  CREATE TYPE "public"."enum_credits_kind" AS ENUM('purchase', 'spend', 'bonus', 'refund', 'adjustment');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'review', 'published');
  CREATE TYPE "public"."enum_articles_type" AS ENUM('guide', 'analysis', 'news');
  CREATE TYPE "public"."enum_articles_seo_force_index" AS ENUM('auto', 'index', 'noindex');
  CREATE TYPE "public"."enum_newsletters_status" AS ENUM('draft', 'sending', 'sent');
  CREATE TYPE "public"."enum_subscribers_status" AS ENUM('pending', 'confirmed', 'unsubscribed');
  CREATE TYPE "public"."enum_prospects_kind" AS ENUM('provider', 'manufacturer');
  CREATE TYPE "public"."enum_prospects_status" AS ENUM('no_email', 'to_contact', 'contacted', 'followed', 'replied', 'interested', 'client', 'refused', 'optout');
  CREATE TYPE "public"."enum_prospection_templates_audience" AS ENUM('referenced', 'not_referenced', 'all');
  CREATE TYPE "public"."enum_prospection_templates_step" AS ENUM('first', 'followup');
  CREATE TYPE "public"."enum_backlinks_kind" AS ENUM('listing', 'directory', 'robotics', 'cluster', 'media', 'social');
  CREATE TYPE "public"."enum_backlinks_cost" AS ENUM('free', 'membership', 'paid', 'unknown');
  CREATE TYPE "public"."enum_backlinks_priority" AS ENUM('1', '2', '3');
  CREATE TYPE "public"."enum_backlinks_status" AS ENUM('todo', 'doing', 'live', 'dropped');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor', 'provider', 'buyer');
  CREATE TYPE "public"."enum_announcement_items_kind" AS ENUM('article', 'event', 'news');
  CREATE TYPE "public"."enum_billing_plans_plan" AS ENUM('pro', 'premium', 'exclusive');
  CREATE TABLE "categories_guide_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  CREATE TABLE "categories_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"path" varchar,
  	"parent_id" integer,
  	"cocoon" varchar,
  	"inherit_providers" boolean DEFAULT false,
  	"wave" "enum_categories_wave" DEFAULT 'V1',
  	"hero_image_id" integer,
  	"price_range_min" numeric,
  	"price_range_max" numeric,
  	"indexable" boolean DEFAULT false,
  	"seo_force_index" "enum_categories_seo_force_index" DEFAULT 'auto',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "categories_locales" (
  	"name" varchar NOT NULL,
  	"short_name" varchar,
  	"intro" varchar,
  	"price_range_note" varchar,
  	"seo_title" varchar,
  	"seo_h1" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "sectors_guide_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  CREATE TABLE "sectors_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "sectors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"indexable" boolean DEFAULT false,
  	"seo_force_index" "enum_sectors_seo_force_index" DEFAULT 'auto',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sectors_locales" (
  	"name" varchar NOT NULL,
  	"short_name" varchar,
  	"intro" varchar,
  	"seo_title" varchar,
  	"seo_h1" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "providers_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_providers_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "providers_service_area" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_providers_service_area",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "providers_client_size" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_providers_client_size",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "providers_projects" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"status" "enum_providers_projects_status" DEFAULT 'published',
  	"client" varchar,
  	"client_city" varchar,
  	"duration" "enum_providers_projects_duration",
  	"sector_id" integer,
  	"result" varchar,
  	"description" varchar,
  	"challenges" varchar,
  	"solution" varchar,
  	"impact" varchar,
  	"link" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "providers_certifications" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar
  );
  
  CREATE TABLE "providers_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"checked_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "providers_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_providers_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "providers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"logo_id" integer,
  	"banner_id" integer,
  	"city" varchar,
  	"postcode" varchar,
  	"region" "enum_providers_region",
  	"employees" "enum_providers_employees",
  	"intervention_delay" varchar,
  	"website" varchar,
  	"phone" varchar,
  	"email" varchar,
  	"siren" varchar,
  	"vat" varchar,
  	"founded_year" numeric,
  	"correction_request" varchar,
  	"low_credits_mail_at" timestamp(3) with time zone,
  	"plan" "enum_providers_plan" DEFAULT 'free',
  	"verified" boolean,
  	"claimed" boolean,
  	"status" "enum_providers_status" DEFAULT 'published',
  	"billing_stripe_customer_id" varchar,
  	"billing_subscription_id" varchar,
  	"billing_subscription_status" varchar,
  	"seo_force_index" "enum_providers_seo_force_index" DEFAULT 'auto',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "providers_locales" (
  	"summary" varchar,
  	"seo_title" varchar,
  	"seo_h1" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "providers_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"sectors_id" integer,
  	"media_id" integer
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"provider_id" integer,
  	"rating" numeric NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"author_name" varchar NOT NULL,
  	"author_company" varchar,
  	"author_email" varchar NOT NULL,
  	"status" "enum_reviews_status" DEFAULT 'pending',
  	"lead_id" integer,
  	"reply_draft" varchar,
  	"reply" varchar,
  	"verified_customer" boolean,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "leads_project_needs" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_leads_project_needs",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "leads_assignments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"provider_id" integer NOT NULL,
  	"state" "enum_leads_assignments_state" DEFAULT 'sent',
  	"purchased" boolean,
  	"price_paid" numeric,
  	"sent_at" timestamp(3) with time zone,
  	"unlock_at" timestamp(3) with time zone,
  	"viewed_at" timestamp(3) with time zone,
  	"unlock_mail_sent" boolean
  );
  
  CREATE TABLE "leads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar,
  	"buyer_id" integer,
  	"type" "enum_leads_type" DEFAULT 'quote' NOT NULL,
  	"status" "enum_leads_status" DEFAULT 'new',
  	"project_description" varchar,
  	"project_category_id" integer,
  	"project_other_category" varchar,
  	"project_workstations" "enum_leads_project_workstations",
  	"project_sector_id" integer,
  	"project_situation" "enum_leads_project_situation",
  	"project_budget" "enum_leads_project_budget",
  	"project_timeline" "enum_leads_project_timeline",
  	"project_postcode" varchar,
  	"contact_first_name" varchar,
  	"contact_last_name" varchar,
  	"contact_job_title" varchar,
  	"contact_email" varchar,
  	"contact_phone" varchar,
  	"contact_company" varchar,
  	"contact_website" varchar,
  	"contact_siren" varchar,
  	"company" varchar,
  	"category" varchar,
  	"marketplace_open" boolean,
  	"marketplace_price_credits" numeric,
  	"marketplace_max_buyers" numeric DEFAULT 3,
  	"marketplace_closes_at" timestamp(3) with time zone,
  	"marketplace_opened_at" timestamp(3) with time zone,
  	"follow_up_sent_at" timestamp(3) with time zone,
  	"follow_up_reminder_sent_at" timestamp(3) with time zone,
  	"follow_up_contacted" "enum_leads_follow_up_contacted",
  	"follow_up_review_ask_sent_at" timestamp(3) with time zone,
  	"tracking_source_page" varchar,
  	"tracking_trigger" "enum_leads_tracking_trigger",
  	"tracking_trade" varchar,
  	"tracking_utm" varchar,
  	"tracking_consent" boolean,
  	"internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "credits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"provider_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"kind" "enum_credits_kind" DEFAULT 'purchase' NOT NULL,
  	"label" varchar,
  	"lead_id" integer,
  	"amount_paid_ht" numeric,
  	"reference" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sponsorships" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"provider_id" integer NOT NULL,
  	"page_path" varchar NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "articles_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"youtube_id" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"channel" varchar NOT NULL
  );
  
  CREATE TABLE "articles_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "articles_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"checked_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"seed_rev" numeric,
  	"slug" varchar,
  	"status" "enum_articles_status" DEFAULT 'draft',
  	"type" "enum_articles_type" DEFAULT 'guide' NOT NULL,
  	"path" varchar,
  	"published_at" timestamp(3) with time zone,
  	"author_name" varchar DEFAULT 'La rédaction Quel Infogérant',
  	"cover_id" integer,
  	"seo_force_index" "enum_articles_seo_force_index" DEFAULT 'auto',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "articles_locales" (
  	"title" varchar NOT NULL,
  	"excerpt" varchar NOT NULL,
  	"content" jsonb,
  	"seo_title" varchar,
  	"seo_h1" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "articles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "newsletters" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"subject" varchar,
  	"preheader" varchar,
  	"intro" varchar,
  	"status" "enum_newsletters_status" DEFAULT 'draft',
  	"sent_at" timestamp(3) with time zone,
  	"sent_count" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "newsletters_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer
  );
  
  CREATE TABLE "subscribers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"status" "enum_subscribers_status" DEFAULT 'pending' NOT NULL,
  	"source" varchar,
  	"confirmed_at" timestamp(3) with time zone,
  	"unsubscribed_at" timestamp(3) with time zone,
  	"confirm_mail_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prospects_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"source" varchar,
  	"found_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "prospects_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"sent_at" timestamp(3) with time zone,
  	"template" varchar,
  	"to" varchar
  );
  
  CREATE TABLE "prospects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"kind" "enum_prospects_kind" DEFAULT 'provider',
  	"website" varchar,
  	"contact_name" varchar,
  	"notes" varchar,
  	"status" "enum_prospects_status" DEFAULT 'no_email',
  	"provider_id" integer,
  	"referenced" boolean,
  	"last_sent_at" timestamp(3) with time zone,
  	"sent_count" numeric DEFAULT 0,
  	"scraped_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prospection_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"audience" "enum_prospection_templates_audience" DEFAULT 'referenced' NOT NULL,
  	"step" "enum_prospection_templates_step" DEFAULT 'first' NOT NULL,
  	"delay_days" numeric DEFAULT 5,
  	"subject" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "backlinks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"kind" "enum_backlinks_kind" NOT NULL,
  	"cost" "enum_backlinks_cost" DEFAULT 'unknown',
  	"priority" "enum_backlinks_priority" DEFAULT '2',
  	"status" "enum_backlinks_status" DEFAULT 'todo',
  	"action" varchar,
  	"link_url" varchar,
  	"notes" varchar,
  	"source" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"credit" varchar,
  	"bg_color" varchar,
  	"bg_checked" boolean,
  	"photo_pass" numeric,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"login_code_hash" varchar,
  	"login_code_expires" timestamp(3) with time zone,
  	"login_code_attempts" numeric DEFAULT 0,
  	"mail_digest" boolean DEFAULT true,
  	"job_title" varchar,
  	"phone" varchar,
  	"role" "enum_users_role" DEFAULT 'provider' NOT NULL,
  	"company_name" varchar,
  	"provider_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"providers_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"sectors_id" integer,
  	"providers_id" integer,
  	"reviews_id" integer,
  	"leads_id" integer,
  	"credits_id" integer,
  	"sponsorships_id" integer,
  	"articles_id" integer,
  	"newsletters_id" integer,
  	"subscribers_id" integer,
  	"prospects_id" integer,
  	"prospection_templates_id" integer,
  	"backlinks_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "announcement_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_announcement_items_kind" DEFAULT 'article' NOT NULL,
  	"starts_at" timestamp(3) with time zone,
  	"ends_at" timestamp(3) with time zone,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "announcement_items_locales" (
  	"text" varchar NOT NULL,
  	"link_label" varchar DEFAULT 'En savoir plus',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "announcement" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "billing_packs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"credits" numeric NOT NULL,
  	"price_ht" numeric NOT NULL,
  	"note" varchar,
  	"first_purchase_only" boolean
  );
  
  CREATE TABLE "billing_plans_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "billing_plans" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"plan" "enum_billing_plans_plan" NOT NULL,
  	"price_label" varchar NOT NULL,
  	"stripe_price_id" varchar,
  	"monthly_credits" numeric,
  	"name" varchar,
  	"annual_price_label" varchar,
  	"stripe_annual_price_id" varchar,
  	"annual_note" varchar,
  	"highlight" boolean,
  	"tagline" varchar
  );
  
  CREATE TABLE "billing" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_lead_credits" numeric,
  	"lead_credits_by_budget_s1_5" numeric,
  	"lead_credits_by_budget_s6_20" numeric,
  	"lead_credits_by_budget_s21_50" numeric,
  	"lead_credits_by_budget_s51_200" numeric,
  	"lead_credits_by_budget_s200p" numeric,
  	"lead_credits_by_budget_unknown" numeric,
  	"sponsored_price_label" varchar,
  	"sponsored_terms" varchar,
  	"vat_mention" varchar DEFAULT 'TVA non applicable, art. 293 B du CGI',
  	"automatic_tax" boolean DEFAULT false,
  	"transfer_note" varchar DEFAULT 'Le paiement en ligne arrive bientôt. En attendant, écrivez-nous depuis le formulaire « Être recontacté » : nous vous envoyons une facture et créditons votre compte à réception du virement.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "categories_guide_sections" ADD CONSTRAINT "categories_guide_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories_faq" ADD CONSTRAINT "categories_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories_locales" ADD CONSTRAINT "categories_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sectors_guide_sections" ADD CONSTRAINT "sectors_guide_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sectors_faq" ADD CONSTRAINT "sectors_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sectors_locales" ADD CONSTRAINT "sectors_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_types" ADD CONSTRAINT "providers_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_service_area" ADD CONSTRAINT "providers_service_area_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_client_size" ADD CONSTRAINT "providers_client_size_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_projects" ADD CONSTRAINT "providers_projects_sector_id_sectors_id_fk" FOREIGN KEY ("sector_id") REFERENCES "public"."sectors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "providers_projects" ADD CONSTRAINT "providers_projects_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "providers_projects" ADD CONSTRAINT "providers_projects_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_certifications" ADD CONSTRAINT "providers_certifications_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_sources" ADD CONSTRAINT "providers_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_languages" ADD CONSTRAINT "providers_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers" ADD CONSTRAINT "providers_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "providers" ADD CONSTRAINT "providers_banner_id_media_id_fk" FOREIGN KEY ("banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "providers_locales" ADD CONSTRAINT "providers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_rels" ADD CONSTRAINT "providers_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_rels" ADD CONSTRAINT "providers_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_rels" ADD CONSTRAINT "providers_rels_sectors_fk" FOREIGN KEY ("sectors_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "providers_rels" ADD CONSTRAINT "providers_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads_project_needs" ADD CONSTRAINT "leads_project_needs_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "leads_assignments" ADD CONSTRAINT "leads_assignments_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads_assignments" ADD CONSTRAINT "leads_assignments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_project_category_id_categories_id_fk" FOREIGN KEY ("project_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_project_sector_id_sectors_id_fk" FOREIGN KEY ("project_sector_id") REFERENCES "public"."sectors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credits" ADD CONSTRAINT "credits_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credits" ADD CONSTRAINT "credits_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sponsorships" ADD CONSTRAINT "sponsorships_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_videos" ADD CONSTRAINT "articles_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_faq" ADD CONSTRAINT "articles_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_sources" ADD CONSTRAINT "articles_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_locales" ADD CONSTRAINT "articles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "newsletters_rels" ADD CONSTRAINT "newsletters_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "newsletters_rels" ADD CONSTRAINT "newsletters_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prospects_emails" ADD CONSTRAINT "prospects_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prospects_history" ADD CONSTRAINT "prospects_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prospects" ADD CONSTRAINT "prospects_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_providers_fk" FOREIGN KEY ("providers_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sectors_fk" FOREIGN KEY ("sectors_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_providers_fk" FOREIGN KEY ("providers_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_leads_fk" FOREIGN KEY ("leads_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_credits_fk" FOREIGN KEY ("credits_id") REFERENCES "public"."credits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sponsorships_fk" FOREIGN KEY ("sponsorships_id") REFERENCES "public"."sponsorships"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_newsletters_fk" FOREIGN KEY ("newsletters_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscribers_fk" FOREIGN KEY ("subscribers_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prospects_fk" FOREIGN KEY ("prospects_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prospection_templates_fk" FOREIGN KEY ("prospection_templates_id") REFERENCES "public"."prospection_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_backlinks_fk" FOREIGN KEY ("backlinks_id") REFERENCES "public"."backlinks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcement_items" ADD CONSTRAINT "announcement_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."announcement"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcement_items_locales" ADD CONSTRAINT "announcement_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."announcement_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "billing_packs" ADD CONSTRAINT "billing_packs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."billing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "billing_plans_features" ADD CONSTRAINT "billing_plans_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."billing_plans"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "billing_plans" ADD CONSTRAINT "billing_plans_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."billing"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "categories_guide_sections_order_idx" ON "categories_guide_sections" USING btree ("_order");
  CREATE INDEX "categories_guide_sections_parent_id_idx" ON "categories_guide_sections" USING btree ("_parent_id");
  CREATE INDEX "categories_guide_sections_locale_idx" ON "categories_guide_sections" USING btree ("_locale");
  CREATE INDEX "categories_faq_order_idx" ON "categories_faq" USING btree ("_order");
  CREATE INDEX "categories_faq_parent_id_idx" ON "categories_faq" USING btree ("_parent_id");
  CREATE INDEX "categories_faq_locale_idx" ON "categories_faq" USING btree ("_locale");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_path_idx" ON "categories" USING btree ("path");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_hero_image_idx" ON "categories" USING btree ("hero_image_id");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "categories_locales_locale_parent_id_unique" ON "categories_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "categories_locales_parent_id_idx" ON "categories_locales" USING btree ("_parent_id");
  CREATE INDEX "sectors_guide_sections_order_idx" ON "sectors_guide_sections" USING btree ("_order");
  CREATE INDEX "sectors_guide_sections_parent_id_idx" ON "sectors_guide_sections" USING btree ("_parent_id");
  CREATE INDEX "sectors_guide_sections_locale_idx" ON "sectors_guide_sections" USING btree ("_locale");
  CREATE INDEX "sectors_faq_order_idx" ON "sectors_faq" USING btree ("_order");
  CREATE INDEX "sectors_faq_parent_id_idx" ON "sectors_faq" USING btree ("_parent_id");
  CREATE INDEX "sectors_faq_locale_idx" ON "sectors_faq" USING btree ("_locale");
  CREATE UNIQUE INDEX "sectors_slug_idx" ON "sectors" USING btree ("slug");
  CREATE INDEX "sectors_updated_at_idx" ON "sectors" USING btree ("updated_at");
  CREATE INDEX "sectors_created_at_idx" ON "sectors" USING btree ("created_at");
  CREATE UNIQUE INDEX "sectors_locales_locale_parent_id_unique" ON "sectors_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "sectors_locales_parent_id_idx" ON "sectors_locales" USING btree ("_parent_id");
  CREATE INDEX "providers_types_order_idx" ON "providers_types" USING btree ("order");
  CREATE INDEX "providers_types_parent_idx" ON "providers_types" USING btree ("parent_id");
  CREATE INDEX "providers_service_area_order_idx" ON "providers_service_area" USING btree ("order");
  CREATE INDEX "providers_service_area_parent_idx" ON "providers_service_area" USING btree ("parent_id");
  CREATE INDEX "providers_client_size_order_idx" ON "providers_client_size" USING btree ("order");
  CREATE INDEX "providers_client_size_parent_idx" ON "providers_client_size" USING btree ("parent_id");
  CREATE INDEX "providers_projects_order_idx" ON "providers_projects" USING btree ("_order");
  CREATE INDEX "providers_projects_parent_id_idx" ON "providers_projects" USING btree ("_parent_id");
  CREATE INDEX "providers_projects_sector_idx" ON "providers_projects" USING btree ("sector_id");
  CREATE INDEX "providers_projects_image_idx" ON "providers_projects" USING btree ("image_id");
  CREATE INDEX "providers_certifications_order_idx" ON "providers_certifications" USING btree ("_order");
  CREATE INDEX "providers_certifications_parent_id_idx" ON "providers_certifications" USING btree ("_parent_id");
  CREATE INDEX "providers_sources_order_idx" ON "providers_sources" USING btree ("_order");
  CREATE INDEX "providers_sources_parent_id_idx" ON "providers_sources" USING btree ("_parent_id");
  CREATE INDEX "providers_languages_order_idx" ON "providers_languages" USING btree ("order");
  CREATE INDEX "providers_languages_parent_idx" ON "providers_languages" USING btree ("parent_id");
  CREATE UNIQUE INDEX "providers_slug_idx" ON "providers" USING btree ("slug");
  CREATE INDEX "providers_logo_idx" ON "providers" USING btree ("logo_id");
  CREATE INDEX "providers_banner_idx" ON "providers" USING btree ("banner_id");
  CREATE INDEX "providers_updated_at_idx" ON "providers" USING btree ("updated_at");
  CREATE INDEX "providers_created_at_idx" ON "providers" USING btree ("created_at");
  CREATE UNIQUE INDEX "providers_locales_locale_parent_id_unique" ON "providers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "providers_locales_parent_id_idx" ON "providers_locales" USING btree ("_parent_id");
  CREATE INDEX "providers_rels_order_idx" ON "providers_rels" USING btree ("order");
  CREATE INDEX "providers_rels_parent_idx" ON "providers_rels" USING btree ("parent_id");
  CREATE INDEX "providers_rels_path_idx" ON "providers_rels" USING btree ("path");
  CREATE INDEX "providers_rels_categories_id_idx" ON "providers_rels" USING btree ("categories_id");
  CREATE INDEX "providers_rels_sectors_id_idx" ON "providers_rels" USING btree ("sectors_id");
  CREATE INDEX "providers_rels_media_id_idx" ON "providers_rels" USING btree ("media_id");
  CREATE INDEX "reviews_provider_idx" ON "reviews" USING btree ("provider_id");
  CREATE INDEX "reviews_lead_idx" ON "reviews" USING btree ("lead_id");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE INDEX "leads_project_needs_order_idx" ON "leads_project_needs" USING btree ("order");
  CREATE INDEX "leads_project_needs_parent_idx" ON "leads_project_needs" USING btree ("parent_id");
  CREATE INDEX "leads_assignments_order_idx" ON "leads_assignments" USING btree ("_order");
  CREATE INDEX "leads_assignments_parent_id_idx" ON "leads_assignments" USING btree ("_parent_id");
  CREATE INDEX "leads_assignments_provider_idx" ON "leads_assignments" USING btree ("provider_id");
  CREATE INDEX "leads_buyer_idx" ON "leads" USING btree ("buyer_id");
  CREATE INDEX "leads_project_project_category_idx" ON "leads" USING btree ("project_category_id");
  CREATE INDEX "leads_project_project_sector_idx" ON "leads" USING btree ("project_sector_id");
  CREATE INDEX "leads_updated_at_idx" ON "leads" USING btree ("updated_at");
  CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");
  CREATE INDEX "credits_provider_idx" ON "credits" USING btree ("provider_id");
  CREATE INDEX "credits_lead_idx" ON "credits" USING btree ("lead_id");
  CREATE INDEX "credits_reference_idx" ON "credits" USING btree ("reference");
  CREATE INDEX "credits_updated_at_idx" ON "credits" USING btree ("updated_at");
  CREATE INDEX "credits_created_at_idx" ON "credits" USING btree ("created_at");
  CREATE INDEX "sponsorships_provider_idx" ON "sponsorships" USING btree ("provider_id");
  CREATE INDEX "sponsorships_page_path_idx" ON "sponsorships" USING btree ("page_path");
  CREATE INDEX "sponsorships_updated_at_idx" ON "sponsorships" USING btree ("updated_at");
  CREATE INDEX "sponsorships_created_at_idx" ON "sponsorships" USING btree ("created_at");
  CREATE INDEX "articles_videos_order_idx" ON "articles_videos" USING btree ("_order");
  CREATE INDEX "articles_videos_parent_id_idx" ON "articles_videos" USING btree ("_parent_id");
  CREATE INDEX "articles_faq_order_idx" ON "articles_faq" USING btree ("_order");
  CREATE INDEX "articles_faq_parent_id_idx" ON "articles_faq" USING btree ("_parent_id");
  CREATE INDEX "articles_faq_locale_idx" ON "articles_faq" USING btree ("_locale");
  CREATE INDEX "articles_sources_order_idx" ON "articles_sources" USING btree ("_order");
  CREATE INDEX "articles_sources_parent_id_idx" ON "articles_sources" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE UNIQUE INDEX "articles_path_idx" ON "articles" USING btree ("path");
  CREATE INDEX "articles_cover_idx" ON "articles" USING btree ("cover_id");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE UNIQUE INDEX "articles_locales_locale_parent_id_unique" ON "articles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "articles_locales_parent_id_idx" ON "articles_locales" USING btree ("_parent_id");
  CREATE INDEX "articles_rels_order_idx" ON "articles_rels" USING btree ("order");
  CREATE INDEX "articles_rels_parent_idx" ON "articles_rels" USING btree ("parent_id");
  CREATE INDEX "articles_rels_path_idx" ON "articles_rels" USING btree ("path");
  CREATE INDEX "articles_rels_categories_id_idx" ON "articles_rels" USING btree ("categories_id");
  CREATE INDEX "newsletters_updated_at_idx" ON "newsletters" USING btree ("updated_at");
  CREATE INDEX "newsletters_created_at_idx" ON "newsletters" USING btree ("created_at");
  CREATE INDEX "newsletters_rels_order_idx" ON "newsletters_rels" USING btree ("order");
  CREATE INDEX "newsletters_rels_parent_idx" ON "newsletters_rels" USING btree ("parent_id");
  CREATE INDEX "newsletters_rels_path_idx" ON "newsletters_rels" USING btree ("path");
  CREATE INDEX "newsletters_rels_articles_id_idx" ON "newsletters_rels" USING btree ("articles_id");
  CREATE UNIQUE INDEX "subscribers_email_idx" ON "subscribers" USING btree ("email");
  CREATE INDEX "subscribers_updated_at_idx" ON "subscribers" USING btree ("updated_at");
  CREATE INDEX "subscribers_created_at_idx" ON "subscribers" USING btree ("created_at");
  CREATE INDEX "prospects_emails_order_idx" ON "prospects_emails" USING btree ("_order");
  CREATE INDEX "prospects_emails_parent_id_idx" ON "prospects_emails" USING btree ("_parent_id");
  CREATE INDEX "prospects_history_order_idx" ON "prospects_history" USING btree ("_order");
  CREATE INDEX "prospects_history_parent_id_idx" ON "prospects_history" USING btree ("_parent_id");
  CREATE INDEX "prospects_name_idx" ON "prospects" USING btree ("name");
  CREATE INDEX "prospects_status_idx" ON "prospects" USING btree ("status");
  CREATE INDEX "prospects_provider_idx" ON "prospects" USING btree ("provider_id");
  CREATE INDEX "prospects_referenced_idx" ON "prospects" USING btree ("referenced");
  CREATE INDEX "prospects_last_sent_at_idx" ON "prospects" USING btree ("last_sent_at");
  CREATE INDEX "prospects_updated_at_idx" ON "prospects" USING btree ("updated_at");
  CREATE INDEX "prospects_created_at_idx" ON "prospects" USING btree ("created_at");
  CREATE INDEX "prospection_templates_updated_at_idx" ON "prospection_templates" USING btree ("updated_at");
  CREATE INDEX "prospection_templates_created_at_idx" ON "prospection_templates" USING btree ("created_at");
  CREATE INDEX "backlinks_status_idx" ON "backlinks" USING btree ("status");
  CREATE INDEX "backlinks_updated_at_idx" ON "backlinks" USING btree ("updated_at");
  CREATE INDEX "backlinks_created_at_idx" ON "backlinks" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_provider_idx" ON "users" USING btree ("provider_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "users_rels_order_idx" ON "users_rels" USING btree ("order");
  CREATE INDEX "users_rels_parent_idx" ON "users_rels" USING btree ("parent_id");
  CREATE INDEX "users_rels_path_idx" ON "users_rels" USING btree ("path");
  CREATE INDEX "users_rels_providers_id_idx" ON "users_rels" USING btree ("providers_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_sectors_id_idx" ON "payload_locked_documents_rels" USING btree ("sectors_id");
  CREATE INDEX "payload_locked_documents_rels_providers_id_idx" ON "payload_locked_documents_rels" USING btree ("providers_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("leads_id");
  CREATE INDEX "payload_locked_documents_rels_credits_id_idx" ON "payload_locked_documents_rels" USING btree ("credits_id");
  CREATE INDEX "payload_locked_documents_rels_sponsorships_id_idx" ON "payload_locked_documents_rels" USING btree ("sponsorships_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_newsletters_id_idx" ON "payload_locked_documents_rels" USING btree ("newsletters_id");
  CREATE INDEX "payload_locked_documents_rels_subscribers_id_idx" ON "payload_locked_documents_rels" USING btree ("subscribers_id");
  CREATE INDEX "payload_locked_documents_rels_prospects_id_idx" ON "payload_locked_documents_rels" USING btree ("prospects_id");
  CREATE INDEX "payload_locked_documents_rels_prospection_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("prospection_templates_id");
  CREATE INDEX "payload_locked_documents_rels_backlinks_id_idx" ON "payload_locked_documents_rels" USING btree ("backlinks_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "announcement_items_order_idx" ON "announcement_items" USING btree ("_order");
  CREATE INDEX "announcement_items_parent_id_idx" ON "announcement_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "announcement_items_locales_locale_parent_id_unique" ON "announcement_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "announcement_items_locales_parent_id_idx" ON "announcement_items_locales" USING btree ("_parent_id");
  CREATE INDEX "billing_packs_order_idx" ON "billing_packs" USING btree ("_order");
  CREATE INDEX "billing_packs_parent_id_idx" ON "billing_packs" USING btree ("_parent_id");
  CREATE INDEX "billing_plans_features_order_idx" ON "billing_plans_features" USING btree ("_order");
  CREATE INDEX "billing_plans_features_parent_id_idx" ON "billing_plans_features" USING btree ("_parent_id");
  CREATE INDEX "billing_plans_order_idx" ON "billing_plans" USING btree ("_order");
  CREATE INDEX "billing_plans_parent_id_idx" ON "billing_plans" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "categories_guide_sections" CASCADE;
  DROP TABLE "categories_faq" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "categories_locales" CASCADE;
  DROP TABLE "sectors_guide_sections" CASCADE;
  DROP TABLE "sectors_faq" CASCADE;
  DROP TABLE "sectors" CASCADE;
  DROP TABLE "sectors_locales" CASCADE;
  DROP TABLE "providers_types" CASCADE;
  DROP TABLE "providers_service_area" CASCADE;
  DROP TABLE "providers_client_size" CASCADE;
  DROP TABLE "providers_projects" CASCADE;
  DROP TABLE "providers_certifications" CASCADE;
  DROP TABLE "providers_sources" CASCADE;
  DROP TABLE "providers_languages" CASCADE;
  DROP TABLE "providers" CASCADE;
  DROP TABLE "providers_locales" CASCADE;
  DROP TABLE "providers_rels" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "leads_project_needs" CASCADE;
  DROP TABLE "leads_assignments" CASCADE;
  DROP TABLE "leads" CASCADE;
  DROP TABLE "credits" CASCADE;
  DROP TABLE "sponsorships" CASCADE;
  DROP TABLE "articles_videos" CASCADE;
  DROP TABLE "articles_faq" CASCADE;
  DROP TABLE "articles_sources" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "articles_locales" CASCADE;
  DROP TABLE "articles_rels" CASCADE;
  DROP TABLE "newsletters" CASCADE;
  DROP TABLE "newsletters_rels" CASCADE;
  DROP TABLE "subscribers" CASCADE;
  DROP TABLE "prospects_emails" CASCADE;
  DROP TABLE "prospects_history" CASCADE;
  DROP TABLE "prospects" CASCADE;
  DROP TABLE "prospection_templates" CASCADE;
  DROP TABLE "backlinks" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "users_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "announcement_items" CASCADE;
  DROP TABLE "announcement_items_locales" CASCADE;
  DROP TABLE "announcement" CASCADE;
  DROP TABLE "billing_packs" CASCADE;
  DROP TABLE "billing_plans_features" CASCADE;
  DROP TABLE "billing_plans" CASCADE;
  DROP TABLE "billing" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_categories_wave";
  DROP TYPE "public"."enum_categories_seo_force_index";
  DROP TYPE "public"."enum_sectors_seo_force_index";
  DROP TYPE "public"."enum_providers_types";
  DROP TYPE "public"."enum_providers_service_area";
  DROP TYPE "public"."enum_providers_client_size";
  DROP TYPE "public"."enum_providers_projects_status";
  DROP TYPE "public"."enum_providers_projects_duration";
  DROP TYPE "public"."enum_providers_languages";
  DROP TYPE "public"."enum_providers_region";
  DROP TYPE "public"."enum_providers_employees";
  DROP TYPE "public"."enum_providers_plan";
  DROP TYPE "public"."enum_providers_status";
  DROP TYPE "public"."enum_providers_seo_force_index";
  DROP TYPE "public"."enum_reviews_status";
  DROP TYPE "public"."enum_leads_project_needs";
  DROP TYPE "public"."enum_leads_assignments_state";
  DROP TYPE "public"."enum_leads_type";
  DROP TYPE "public"."enum_leads_status";
  DROP TYPE "public"."enum_leads_project_workstations";
  DROP TYPE "public"."enum_leads_project_situation";
  DROP TYPE "public"."enum_leads_project_budget";
  DROP TYPE "public"."enum_leads_project_timeline";
  DROP TYPE "public"."enum_leads_follow_up_contacted";
  DROP TYPE "public"."enum_leads_tracking_trigger";
  DROP TYPE "public"."enum_credits_kind";
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum_articles_type";
  DROP TYPE "public"."enum_articles_seo_force_index";
  DROP TYPE "public"."enum_newsletters_status";
  DROP TYPE "public"."enum_subscribers_status";
  DROP TYPE "public"."enum_prospects_kind";
  DROP TYPE "public"."enum_prospects_status";
  DROP TYPE "public"."enum_prospection_templates_audience";
  DROP TYPE "public"."enum_prospection_templates_step";
  DROP TYPE "public"."enum_backlinks_kind";
  DROP TYPE "public"."enum_backlinks_cost";
  DROP TYPE "public"."enum_backlinks_priority";
  DROP TYPE "public"."enum_backlinks_status";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_announcement_items_kind";
  DROP TYPE "public"."enum_billing_plans_plan";`)
}
