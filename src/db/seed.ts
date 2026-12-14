import { seedBaseData } from "./seed-data";

async function main() {
  console.log("Seeding RoomNext base data (roles, permissions, Sikkim locations, amenities)...");
  await seedBaseData();
  console.log("Database base data seeded successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
