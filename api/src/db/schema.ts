import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** Inspection job. Status flows requested -> completed; failures stay requested. */
export const job = pgTable("job", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  siteName: text("site_name"),
  status: text("status").notNull().default("requested"),
  priority: text("priority").notNull().default("medium"),
  tradesmanTrade: text("tradesman_trade"),
  severity: text("severity"),
  costBand: text("cost_band"),
  source: text("source").notNull().default("forge"),
  requesterName: text("requester_name"),
  requesterContact: text("requester_contact"),
  businessName: text("business_name"),
  propertyAddress: text("property_address"),
  block: text("block"),
  propertyType: text("property_type"),
  propertyTypeOther: text("property_type_other"),
  checkinType: text("checkin_type"),
  country: text("country"),
  propertyRole: text("property_role"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const siteReport = pgTable("site_report", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id").references(() => job.id, { onDelete: "cascade" }),
  author: text("author"),
  notes: text("notes").notNull(),
  siteCondition: text("site_condition"),
  hazards: text("hazards"),
  materials: text("materials"),
  nextSteps: text("next_steps"),
  mediaUrls: text("media_urls").array(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const siteMedia = pgTable("site_media", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id")
    .references(() => job.id, { onDelete: "cascade" })
    .notNull(),
  kind: text("kind").notNull(),
  filename: text("filename").notNull(),
  blobUrl: text("blob_url"),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  narration: text("narration"),
  transcript: text("transcript"),
  visualDescription: text("visual_description"),
  detectedTrade: text("detected_trade"),
  regions: text("regions"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const checklistItem = pgTable("checklist_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id")
    .references(() => job.id, { onDelete: "cascade" })
    .notNull(),
  section: text("section").notNull(),
  label: text("label").notNull(),
  checked: boolean("checked").notNull().default(false),
  note: text("note"),
  sort: integer("sort").notNull().default(0),
});

export const jobNotes = pgTable("job_notes", {
  jobId: uuid("job_id")
    .primaryKey()
    .references(() => job.id, { onDelete: "cascade" }),
  siteCondition: text("site_condition"),
  hazards: text("hazards"),
  materials: text("materials"),
  nextSteps: text("next_steps"),
});

export type Job = typeof job.$inferSelect;
export type NewJob = typeof job.$inferInsert;
export type SiteReport = typeof siteReport.$inferSelect;
export type NewSiteReport = typeof siteReport.$inferInsert;
export type SiteMedia = typeof siteMedia.$inferSelect;
export type ChecklistItem = typeof checklistItem.$inferSelect;
