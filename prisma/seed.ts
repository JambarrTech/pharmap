import { Prisma } from "@prisma/client";

export async function main() {
  const { prisma } = await import("../src/lib/db");

  const places = [
    { name: "Pharmacie du Centre", kind: "PHARMACY", district: "Centre-ville", phone: "77 000 00 00", mapX: 49, mapY: 42, distanceM: 350, services: "Médicaments, conseils, tests rapides", openHour: 8, closeHour: 22, alwaysOpen: false },
    { name: "Pharmacie de la Gare", kind: "PHARMACY", district: "Quartier de la Gare", phone: "77 000 00 01", mapX: 22, mapY: 34, distanceM: 1200, services: "Médicaments, matériel médical", openHour: 8, closeHour: 22, alwaysOpen: false },
    { name: "Pharmacie du Marché", kind: "PHARMACY", district: "Marché central", phone: "77 000 00 02", mapX: 74, mapY: 32, distanceM: 900, services: "Médicaments, produits de soin", openHour: 8, closeHour: 22, alwaysOpen: false },
    { name: "Pharmacie des Baobabs", kind: "PHARMACY", district: "Quartier Nord", phone: "77 000 00 03", mapX: 62, mapY: 64, distanceM: 2100, services: "Médicaments, conseils", openHour: 8, closeHour: 22, alwaysOpen: false },
    { name: "Centre de santé [Nom]", kind: "HEALTH_CENTER", district: "Quartier [Nom]", phone: "77 000 00 04", mapX: 20, mapY: 62, distanceM: 1600, services: "Consultations, vaccination, soins de base", openHour: 8, closeHour: 17, alwaysOpen: false },
    { name: "Hôpital de Tivaouane", kind: "HOSPITAL", district: "Route de Thiès", phone: "77 000 00 05", mapX: 82, mapY: 68, distanceM: 2800, services: "Urgences, hospitalisation, maternité", openHour: null, closeHour: null, alwaysOpen: true },
  ] as const;

  await prisma.announcement.deleteMany();
  await prisma.garde.deleteMany();
  await prisma.place.deleteMany();

  const created = [] as { id: number; name: string }[];
  for (const p of places) {
    const row = await prisma.place.create({ data: p });
    created.push({ id: row.id, name: row.name });
  }
  const idByName = (name: string) => created.find((c) => c.name === name)!.id;

  const today = new Date();
  const base = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  const gardeNames = ["Pharmacie du Centre", "Pharmacie de la Gare", "Pharmacie du Marché", "Pharmacie des Baobabs", "Pharmacie du Centre", "Pharmacie de la Gare", "Pharmacie du Marché"];
  for (let i = 0; i < gardeNames.length; i++) {
    const date = new Date(base.getTime() + i * 86400000);
    await prisma.garde.create({ data: { date, placeId: idByName(gardeNames[i]) } });
  }

  await prisma.announcement.createMany({
    data: [
      { placeId: idByName("Centre de santé [Nom]"), tag: "Vaccination", title: "Vaccination gratuite des enfants", detail: "Chaque mercredi, de 8h à 12h.", color1: "#087F5B", color2: "#064E4A", icon: "SHIELD", active: true },
      { placeId: idByName("Pharmacie du Centre"), tag: "Dépistage", title: "Test de glycémie gratuit", detail: "Ce samedi, de 9h à 13h, sans rendez-vous.", color1: "#087F5B", color2: "#064E4A", icon: "FLASK", active: true },
      { placeId: idByName("Hôpital de Tivaouane"), tag: "Don du sang", title: "Collecte de sang à l'hôpital", detail: "Jeudi prochain, de 9h à 15h.", color1: "#F0B45A", color2: "#B82E1B", icon: "DROP", active: true },
    ],
  });

  console.log("Seeded:", { places: created.length, gardes: gardeNames.length, announcements: 3 });
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
