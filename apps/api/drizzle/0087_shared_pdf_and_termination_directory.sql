CREATE TABLE "health_termination_contacts" (
	"id" integer PRIMARY KEY NOT NULL,
	"contact" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shared_pdfs" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"owner_email" text NOT NULL,
	"notify_email" text NOT NULL,
	"upload_key" text NOT NULL,
	"upload_hash" text NOT NULL,
	"name" text NOT NULL,
	"source_key" text NOT NULL,
	"source_hash" text NOT NULL,
	"pages" integer NOT NULL,
	"zone" jsonb,
	"share_nonce" text NOT NULL,
	"token_hash" text,
	"state" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone,
	"signed_at" timestamp (3) with time zone,
	"drawing" jsonb,
	"submit_key" text,
	"submit_hash" text,
	"object_key" text NOT NULL,
	"pdf_hash" text,
	"pdf_size" integer,
	"email_state" text DEFAULT 'pending' NOT NULL,
	"email_started_at" timestamp (3) with time zone,
	"email_sent_at" timestamp (3) with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"lease_token" text,
	"lease_until" timestamp (3) with time zone,
	CONSTRAINT "shared_pdf_state" CHECK ("shared_pdfs"."state" in ('draft','shared','received','completed','failed','revoked')),
	CONSTRAINT "shared_pdf_email" CHECK ("shared_pdfs"."email_state" in ('pending','sent','failed')),
	CONSTRAINT "shared_pdf_archive" CHECK ("shared_pdfs"."state"<>'completed' or ("shared_pdfs"."pdf_hash" is not null and "shared_pdfs"."pdf_size">0)),
	CONSTRAINT "shared_pdf_pages" CHECK ("shared_pdfs"."pages" between 1 and 30)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "shared_pdf_upload" ON "shared_pdfs" USING btree ("owner_id","upload_key");--> statement-breakpoint
CREATE UNIQUE INDEX "shared_pdf_token" ON "shared_pdfs" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "shared_pdf_owner" ON "shared_pdfs" USING btree ("owner_id","created_at","id");--> statement-breakpoint
CREATE INDEX "shared_pdf_pending" ON "shared_pdfs" USING btree ("next_attempt_at");
--> statement-breakpoint
INSERT INTO health_termination_contacts(id,contact) VALUES
(8, '{"id":8,"name":"CSS Assurance-maladie SA","aliases":["CSS"],"street":"Tribschenstrasse 21, Postfach 2568","postalCode":"6002","city":"Luzern","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(32, '{"id":32,"name":"Aquilana Versicherungen","aliases":["Aquilana"],"street":"Bruggerstrasse 46","postalCode":"5401","city":"Baden","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(134, '{"id":134,"name":"Einsiedler Krankenkasse","aliases":["Einsiedler"],"street":"Kronenstrasse 19, Postfach 57","postalCode":"8840","city":"Einsiedeln","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(194, '{"id":194,"name":"Sumiswalder Krankenkasse","aliases":["Sumiswalder"],"street":"Spitalstrasse 47","postalCode":"3454","city":"Sumiswald","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(246, '{"id":246,"name":"Genossenschaft Krankenkasse Steffisburg","aliases":["Steffisburg"],"street":"Unterdorfstrasse 37, Postfach","postalCode":"3612","city":"Steffisburg","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(290, '{"id":290,"name":"CONCORDIA Assurance suisse de maladie et accidents SA","aliases":["Concordia"],"street":"Bundesplatz 15","postalCode":"6002","city":"Luzern","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(312, '{"id":312,"name":"Atupri Assurance de la santé SA","aliases":["Atupri"],"street":"Laupenstrasse 18","postalCode":"3008","city":"Bern","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(343, '{"id":343,"name":"Avenir Assurance Maladie SA","aliases":["Avenir","Groupe Mutuel"],"street":"Rue des Cèdres 5","postalCode":"1919","city":"Martigny","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(360, '{"id":360,"name":"Krankenkasse Luzerner Hinterland","aliases":["Luzerner Hinterland"],"street":"Luzernstrasse 19","postalCode":"6144","city":"Zell LU","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(376, '{"id":376,"name":"KPT Caisse-maladie SA","aliases":["KPT","CPT"],"street":"Wankdorfallee 3, Postfach","postalCode":"3001","city":"Bern","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(455, '{"id":455,"name":"ÖKK Kranken- und Unfallversicherungen AG","aliases":["ÖKK","Oekk"],"street":"Bahnhofstrasse 13","postalCode":"7302","city":"Landquart","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(509, '{"id":509,"name":"Vivao Sympany SA","aliases":["Sympany","Vivao"],"street":"Peter Merian-Weg 4","postalCode":"4002","city":"Basel","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(780, '{"id":780,"name":"Genossenschaft Glarner Krankenversicherung","aliases":["Glarner"],"street":"Abläsch 8, Postfach","postalCode":"8762","city":"Schwanden","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(820, '{"id":820,"name":"curaulta","aliases":["curaulta"],"street":"Postfach 22","postalCode":"7144","city":"Vella","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(881, '{"id":881,"name":"EGK Grundversicherungen AG","aliases":["EGK"],"street":"Birspark 1","postalCode":"4242","city":"Laufen","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(923, '{"id":923,"name":"Genossenschaft KRANKENKASSE SLKK","aliases":["SLKK"],"street":"Hofwiesenstrasse 370, Postfach 5652","postalCode":"8050","city":"Zürich","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(941, '{"id":941,"name":"sodalis gesundheitsgruppe","aliases":["Sodalis"],"street":"Balfrinstrasse 15","postalCode":"3930","city":"Visp","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(966, '{"id":966,"name":"vita surselva","aliases":["vita surselva","vitasurselva"],"street":"Bahnhofstrasse 33, Postfach 217","postalCode":"7130","city":"Ilanz","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1040, '{"id":1040,"name":"Verein Krankenkasse Visperterminen","aliases":["Visperterminen"],"street":"Dorfstrasse 66","postalCode":"3932","city":"Visperterminen","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1113, '{"id":1113,"name":"Caisse-maladie de la vallée d’Entremont société coopérative","aliases":["Entremont","CMVEO"],"street":"Place centrale 5","postalCode":"1937","city":"Orsières","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1318, '{"id":1318,"name":"Stiftung Krankenkasse Wädenswil","aliases":["Wädenswil"],"street":"Industriestrasse 15","postalCode":"8820","city":"Wädenswil","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1322, '{"id":1322,"name":"Krankenkasse Birchmeier","aliases":["Birchmeier"],"street":"Hauptstrasse 22","postalCode":"5444","city":"Künten","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1384, '{"id":1384,"name":"SWICA Assurance-maladie SA","aliases":["SWICA"],"street":"Römerstrasse 37","postalCode":"8401","city":"Winterthur","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1386, '{"id":1386,"name":"Galenos AG","aliases":["Galenos"],"street":"Binzmühlestrasse 95","postalCode":"8050","city":"Zürich","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1401, '{"id":1401,"name":"rhenusana","aliases":["Rhenusana"],"street":"Widnauerstrasse 6","postalCode":"9435","city":"Heerbrugg","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1479, '{"id":1479,"name":"Mutuel Assurance Maladie SA","aliases":["Mutuel","Groupe Mutuel"],"street":"Rue des Cèdres 5","postalCode":"1919","city":"Martigny","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1507, '{"id":1507,"name":"AMB Assurances SA","aliases":["AMB","Groupe Mutuel"],"street":"Route de Verbier 13","postalCode":"1934","city":"Le Châble","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1509, '{"id":1509,"name":"Sanitas Grundversicherungen AG","aliases":["Sanitas"],"street":"Jägergasse 3, Postfach 2010","postalCode":"8021","city":"Zürich","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1535, '{"id":1535,"name":"Philos Assurance Maladie SA","aliases":["Philos","Groupe Mutuel"],"street":"Rue des Cèdres 5","postalCode":"1919","city":"Martigny","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1542, '{"id":1542,"name":"Assura-Basis SA","aliases":["Assura"],"street":"Case postale 61","postalCode":"1009","city":"Pully","sourceUrl":"https://www.assura.ch/fr/nous-contacter","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1555, '{"id":1555,"name":"Visana AG","aliases":["Visana"],"street":"Weltpoststrasse 19, Postfach","postalCode":"3000","city":"Bern 16","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1560, '{"id":1560,"name":"Agrisano Krankenkasse AG","aliases":["Agrisano"],"street":"Laurstrasse 10","postalCode":"5201","city":"Brugg AG","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb),
(1562, '{"id":1562,"name":"Helsana Assurances SA","aliases":["Helsana"],"street":"IDPH Kündigungen D-CH, Postfach","postalCode":"8081","city":"Zürich","sourceUrl":"https://www.helsana.ch/fr/prives/services/assurance/resilier.html","verifiedOn":"2026-11-25","addressKind":"termination"}'::jsonb),
(1568, '{"id":1568,"name":"sana24 AG","aliases":["sana24"],"street":"Weltpoststrasse 19, Postfach","postalCode":"3000","city":"Bern 16","sourceUrl":"https://www.priminfo.admin.ch/downloads/assureurs-maladie-admis-2026-10.xlsx","verifiedOn":"2026-11-25","addressKind":"official"}'::jsonb)
ON CONFLICT (id) DO UPDATE SET contact=EXCLUDED.contact;
