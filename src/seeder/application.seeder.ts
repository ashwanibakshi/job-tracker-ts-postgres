import { CreateApplicationDTO } from "../types/domain";
export const seedApplications: CreateApplicationDTO[] = [
  {
    companyId: 1,
    roleTitle: "Software Engineer",
    monthlyPayUsd: 5000,
    status: "applied",
  },
  {
    companyId: 2,
    roleTitle: "Accountant",
    monthlyPayUsd: 6500,
    status: "screening",
  },
  {
    companyId: 3,
    roleTitle: "Marketing Manger",
    monthlyPayUsd: 6600,
    status: "applied",
  },
];
