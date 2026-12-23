import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { getDb, schema } from "../src/server/db";

loadEnvConfig(process.cwd());

const PLACES = [
  { name: "Pharmacie du Centre", kind: "ph", district: "Centre-ville", phone: "77 000 00 00", mapX: 49, mapY: 42, distanceM: 350, services: "Médicaments, conseils, tests rapides", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9498, lng: -16.8175 },
  { name: "Pharmacie de la Gare", kind: "ph", district: "Quartier de la Gare", phone: "77 000 00 01", mapX: 22, mapY: 34, distanceM: 1200, services: "Médicaments, matériel médical", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9525, lng: -16.824 },
  { name: "Pharmacie du Marché", kind: "ph", district: "Marché central", phone: "77 000 00 02", mapX: 74, mapY: 32, distanceM: 900, services: "Médicaments, produits de soin", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9482, lng: -16.8125 },
  { name: "Pharmacie des Baobabs", kind: "ph", district: "Quartier Nord", phone: "77 000 00 03", mapX: 62, mapY: 64, distanceM: 2100, services: "Médicaments, conseils", openHour: 8, closeHour: 22, alwaysOpen: false, lat: 14.9565, lng: -16.815 },
  { name: "Centre de santé [Nom]", kind: "cs", district: "Quartier [Nom]", phone: "77 000 00 04", mapX: 20, mapY: 62, distanceM: 1600, services: "Consultations, vaccination, soins de base", openHour: 8, closeHour: 17, alwaysOpen: false, lat: 14.954, lng: -16.828 },
  { name: "Hôpital de Tivaouane", kind: "ho", district: "Route de Thiès", phone: "77 000 00 05", mapX: 82, mapY: 68, distanceM: 2800, services: "Urgences, hospitalisation, maternité", openHour: null, closeHour: null, alwaysOpen: true, lat: 14.9445, lng: -16.8095 },
] as const;

const GARDE_NAMES = [
  "Pharmacie du Centre",
  "Pharmacie de la Gare",
  "Pharmacie du Marché",
  "Pharmacie des Baobabs",
  "Pharmacie du Centre",
  "Pharmacie de la Gare",
  "Pharmacie du Marché",
];

const ANNOUNCEMENTS = [
  { place: "Centre de santé [Nom]", tag: "Vaccination", title: "Vaccination gratuite des enfants", detail: "Chaque mercredi, de 8h à 12h.", color1: "#18B07A", color2: "#0B7A53", icon: "shield" },
  { place: "Pharmacie du Centre", tag: "Dépistage", title: "Test de glycémie gratuit", detail: "Ce samedi, de 9h à 13h, sans rendez-vous.", color1: "#27AFC4", color2: "#10667F", icon: "flask" },
  { place: "Hôpital de Tivaouane", tag: "Don du sang", title: "Collecte de sang à l'hôpital", detail: "Jeudi prochain, de 9h à 15h.", color1: "#EE6049", color2: "#B82E1B", icon: "drop" },
] as const;

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

async function main() {
  const db = getDb();

  await db.delete(schema.analyticsEvents);
  await db.delete(schema.auditLog);
  await db.delete(schema.awaMessages);
  await db.delete(schema.awaConversations);
  await db.delete(schema.changeRequests);
  await db.delete(schema.dutyPublications);
  await db.delete(schema.dutySchedule);
  await db.delete(schema.placePhotos);
  await db.delete(schema.placeHours);
  await db.delete(schema.announcements);
  await db.delete(schema.emergencyNumbers);
  await db.delete(schema.users);
  await db.delete(schema.otpCodes);
  await db.delete(schema.settings);
  await db.delete(schema.places);

  const created: { id: number; name: string }[] = [];
  for (const p of PLACES) {
    const [row] = await db
      .insert(schema.places)
      .values({
        name: p.name,
        kind: p.kind,
        district: p.district,
        phone: p.phone,
        services: p.services,
        mapX: p.mapX,
        mapY: p.mapY,
        distanceM: p.distanceM,
        status: "published",
        geom: sql`ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}), 4326)`,
      })
      .returning({ id: schema.places.id, name: schema.places.name });
    created.push(row);
    for (let day = 0; day < 7; day++) {
      await db.insert(schema.placeHours).values({
        placeId: row.id,
        day,
        openHour: p.alwaysOpen ? null : p.openHour,
        closeHour: p.alwaysOpen ? null : p.closeHour,
        alwaysOpen: p.alwaysOpen,
      });
    }
  }

  const idByName = (name: string) => created.find((c) => c.name === name)?.id;
  const base = new Date();
  base.setUTCHours(0, 0, 0, 0);

  for (let i = 0; i < GARDE_NAMES.length; i++) {
    const date = new Date(base.getTime() + i * 86400000);
    await db.insert(schema.dutySchedule).values({
      date: isoDate(date),
      placeId: idByName(GARDE_NAMES[i])!,
      status: "published",
      publishedAt: new Date(),
    });
  }

  for (const a of ANNOUNCEMENTS) {
    await db.insert(schema.announcements).values({
      placeId: idByName(a.place)!,
      tag: a.tag,
      title: a.title,
      detail: a.detail,
      icon: a.icon,
      color1: a.color1,
      color2: a.color2,
      status: "active",
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 30 * 86400000),
    });
  }

  await db.insert(schema.emergencyNumbers).values([
    { label: "SAMU", number: "1515", icon: "ambulance", sortOrder: 0 },
    { label: "Pompiers", number: "18", icon: "flame", sortOrder: 1 },
    { label: "Police", number: "17", icon: "shield", sortOrder: 2 },
  ]);

  await db.insert(schema.settings).values([
    { key: "city", value: { name: "Tivaouane", center: [14.9507, -16.8187], timezone: "Africa/Dakar" } },
    { key: "rotation", value: { order: [], durationDays: 1, forbidConsecutive: true } },
    { key: "demo_banner", value: { enabled: false, label: "Maquette / Démonstration" } },
    { key: "support", value: { phone: "", whatsapp: "", email: "" } },
    { key: "awa", value: { welcome: "Bonjour, je suis Awa.", suggestions: ["Pharmacie de garde", "Ouvert maintenant", "Le plus proche", "Numéros d'urgence"], emergencyKeywords: ["urgence", "1515", "accident"] } },
  ]);

  const adminPhone = process.env.SEED_ADMIN_PHONE || "221770000000";
  await db.insert(schema.users).values({
    phone: adminPhone,
    name: "Super admin",
    role: "super_admin",
    active: true,
  });

  console.log("Seed admin terminé :", { places: created.length, gardes: GARDE_NAMES.length, annonces: ANNOUNCEMENTS.length, adminPhone });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
