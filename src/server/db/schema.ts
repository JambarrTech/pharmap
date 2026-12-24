import {
  type AnyPgColumn,
  bigserial,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/** Point PostGIS (SRID 4326). Les écritures passent par ST_SetSRID(ST_MakePoint(lng, lat), 4326). */
export const geometryPoint = customType<{ data: string; driverData: string }>({
  dataType() {
    return "geometry(Point,4326)";
  },
});

export const roleEnum = pgEnum("role", ["super_admin", "moderateur", "pharmacien"]);
export const placeKindEnum = pgEnum("place_kind", ["ph", "cs", "ho"]);
export const publishStatusEnum = pgEnum("publish_status", ["draft", "published", "archived"]);
export const dutyStatusEnum = pgEnum("duty_status", ["draft", "published"]);
export const requestKindEnum = pgEnum("request_kind", ["hours", "phone", "services", "duty_swap"]);
export const requestStatusEnum = pgEnum("request_status", ["pending", "approved", "rejected"]);
export const announcementIconEnum = pgEnum("announcement_icon", ["shield", "flask", "drop"]);
export const announcementStatusEnum = pgEnum("announcement_status", ["draft", "scheduled", "active", "expired"]);
export const otpChannelEnum = pgEnum("otp_channel", ["sms", "whatsapp"]);
export const awaRoleEnum = pgEnum("awa_role", ["user", "assistant"]);
export const analyticsEventEnum = pgEnum("analytics_event", [
  "screen_view",
  "call_click",
  "route_click",
  "whatsapp_share",
  "search",
  "search_no_result",
  "awa_question",
]);

export const places = pgTable(
  "places",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    kind: placeKindEnum("kind").notNull(),
    district: text("district").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull().default(""),
    services: text("services").notNull().default(""),
    geom: geometryPoint("geom"),
    mapX: integer("map_x").notNull().default(50),
    mapY: integer("map_y").notNull().default(50),
    distanceM: integer("distance_m").notNull().default(0),
    status: publishStatusEnum("status").notNull().default("published"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("places_status_idx").on(t.status),
    index("places_kind_idx").on(t.kind),
    index("places_geom_gist").using("gist", t.geom),
    check("places_map_x_range", sql`${t.mapX} BETWEEN 0 AND 100`),
    check("places_map_y_range", sql`${t.mapY} BETWEEN 0 AND 100`),
    check("places_distance_nonneg", sql`${t.distanceM} >= 0`),
  ],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull().unique(),
    name: text("name").notNull(),
    role: roleEnum("role").notNull().default("pharmacien"),
    placeId: integer("place_id").references((): AnyPgColumn => places.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (t) => [index("users_role_idx").on(t.role), index("users_place_idx").on(t.placeId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    salt: text("salt").notNull(),
    channel: otpChannelEnum("channel").notNull().default("sms"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: smallint("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("otp_codes_phone_created_idx").on(t.phone, t.createdAt)],
);

export const placeHours = pgTable(
  "place_hours",
  {
    id: serial("id").primaryKey(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
    day: smallint("day").notNull(),
    openHour: smallint("open_hour"),
    closeHour: smallint("close_hour"),
    alwaysOpen: boolean("always_open").notNull().default(false),
  },
  (t) => [
    uniqueIndex("place_hours_place_day_uq").on(t.placeId, t.day),
    check("place_hours_day_range", sql`${t.day} BETWEEN 0 AND 6`),
    check("place_hours_open_range", sql`${t.openHour} IS NULL OR ${t.openHour} BETWEEN 0 AND 23`),
    check("place_hours_close_range", sql`${t.closeHour} IS NULL OR ${t.closeHour} BETWEEN 0 AND 24`),
  ],
);

export const placePhotos = pgTable(
  "place_photos",
  {
    id: serial("id").primaryKey(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    position: smallint("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("place_photos_place_idx").on(t.placeId)],
);

export const dutySchedule = pgTable(
  "duty_schedule",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "restrict" }),
    status: dutyStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishedBy: uuid("published_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("duty_schedule_date_idx").on(t.date),
    uniqueIndex("duty_schedule_date_published_uq").on(t.date).where(sql`${t.status} = 'published'`),
    uniqueIndex("duty_schedule_date_draft_uq").on(t.date).where(sql`${t.status} = 'draft'`),
  ],
);

export const dutyPublications = pgTable("duty_publications", {
  id: serial("id").primaryKey(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  publishedBy: uuid("published_by").references(() => users.id, { onDelete: "set null" }),
  snapshot: jsonb("snapshot").notNull(),
}, (t) => [check("duty_publications_period", sql`${t.periodStart} <= ${t.periodEnd}`)]);

export const changeRequests = pgTable(
  "change_requests",
  {
    id: serial("id").primaryKey(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
    requestedBy: uuid("requested_by").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: requestKindEnum("kind").notNull(),
    dutyDate: date("duty_date"),
    targetPlaceId: integer("target_place_id").references(() => places.id, { onDelete: "set null" }),
    before: jsonb("before"),
    after: jsonb("after"),
    status: requestStatusEnum("status").notNull().default("pending"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [index("change_requests_status_idx").on(t.status), index("change_requests_place_idx").on(t.placeId)],
);

export const announcements = pgTable(
  "announcements",
  {
    id: serial("id").primaryKey(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull().default(""),
    icon: announcementIconEnum("icon").notNull().default("shield"),
    color1: text("color1").notNull().default("#18B07A"),
    color2: text("color2").notNull().default("#0B7A53"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    sortOrder: integer("sort_order").notNull().default(0),
    status: announcementStatusEnum("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("announcements_status_dates_idx").on(t.status, t.startsAt, t.endsAt),
    index("announcements_sort_idx").on(t.sortOrder),
    check("announcements_color1_hex", sql`${t.color1} ~ '^#[0-9a-fA-F]{6}$'`),
    check("announcements_color2_hex", sql`${t.color2} ~ '^#[0-9a-fA-F]{6}$'`),
  ],
);

export const emergencyNumbers = pgTable("emergency_numbers", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  number: text("number").notNull(),
  icon: text("icon").notNull().default("phone"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const awaConversations = pgTable("awa_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  anonId: text("anon_id").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
  meta: jsonb("meta"),
});

export const awaMessages = pgTable(
  "awa_messages",
  {
    id: serial("id").primaryKey(),
    conversationId: uuid("conversation_id").notNull().references(() => awaConversations.id, { onDelete: "cascade" }),
    role: awaRoleEnum("role").notNull(),
    content: text("content").notNull(),
    helpful: boolean("helpful"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("awa_messages_conversation_idx").on(t.conversationId, t.createdAt)],
);

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: analyticsEventEnum("type").notNull(),
    path: text("path"),
    placeId: integer("place_id").references(() => places.id, { onDelete: "set null" }),
    query: text("query"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("analytics_events_type_created_idx").on(t.type, t.createdAt), index("analytics_events_place_idx").on(t.placeId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    tableName: text("table_name").notNull(),
    recordId: text("record_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_table_record_idx").on(t.tableName, t.recordId), index("audit_log_created_idx").on(t.createdAt)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PlaceKind = (typeof placeKindEnum.enumValues)[number];
export type AnnouncementIcon = (typeof announcementIconEnum.enumValues)[number];
export type AnnouncementStatus = (typeof announcementStatusEnum.enumValues)[number];
export type User = typeof users.$inferSelect;
export type Place = typeof places.$inferSelect;
export type DutyRow = typeof dutySchedule.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type ChangeRequest = typeof changeRequests.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
