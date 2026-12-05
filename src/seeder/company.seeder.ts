import { CreateCompanyDTO } from "../types/domain";

export const seedCompanies: CreateCompanyDTO[] = [
  {
    name: "Acme Corp",
    website: "https://acme.com",
    isGlobal: true,
    createdAt: new Date(),
  },
  {
    name: "Globex Corporation",
    website: "https://globex.com",
    isGlobal: true,
    createdAt: new Date(),
  },
  {
    name: "Initech",
    website: "https://initech.io",
    isGlobal: false,
    createdAt: new Date(),
  },
];
