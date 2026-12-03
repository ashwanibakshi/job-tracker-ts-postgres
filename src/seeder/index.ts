import { pool } from "../config/db";
import { CompanyBase } from "../repositories/company.repository";
import { ApplicationBase } from "../repositories/application.repository";
import { seedCompanies } from "./company.seeder";
import { seedApplications } from "./application.seeder";

async function seed() {
  const cBase = new CompanyBase();
  const aBase = new ApplicationBase();

  try {
    console.log("Seeding companies...");
    let inserted = 0;
    for (const company of seedCompanies) {
      await cBase.create(company);
      inserted++;
    }
    console.log(`Successfully inserted ${inserted} companies.`);

    console.log("Seeding applications...");
    inserted = 0;
    for (const application of seedApplications) {
      await aBase.create(application);
      inserted++;
    }
    console.log(`Successfully inserted ${inserted} applications.`);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
