ALTER TABLE "shared_pdfs" DROP CONSTRAINT "shared_pdf_state";--> statement-breakpoint
ALTER TABLE "shared_pdfs" DROP CONSTRAINT "shared_pdf_pages";--> statement-breakpoint
ALTER TABLE "shared_pdfs" ALTER COLUMN "state" SET DEFAULT 'checking';--> statement-breakpoint
ALTER TABLE "shared_pdfs" ADD CONSTRAINT "shared_pdf_state" CHECK ("shared_pdfs"."state" in ('checking','rejected','draft','shared','received','completed','failed','revoked'));--> statement-breakpoint
ALTER TABLE "shared_pdfs" ADD CONSTRAINT "shared_pdf_pages" CHECK ("shared_pdfs"."pages" between 0 and 30);