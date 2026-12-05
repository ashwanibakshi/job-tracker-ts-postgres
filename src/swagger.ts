import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Job Applications API",
      version: "1.0.0",
      description: "Auto-updating API documentation",
    },
    servers: [
      {
        url: "http://localhost:3001",
        description: "Local development server",
      },
    ],
    components: {
      schemas: {
        Company: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Acme Corp" },
            website: { type: "string", example: "https://www.acme.corp.com" },
            isGlobal: { type: "boolean", example: true },
          },
        },
        CreateCompanyDTO: {
          type: "object",
          required: ["name", "website", "isGlobal"],
          properties: {
            name: { type: "string", example: "Acme Corp" },
            website: { type: "String", example: "http://www.acme.corp.com" },
            isGlobal: { type: "string", example: true },
          },
        },
        Application: {
          type: "object",
          properties: {
            id: { type: "integer", example: 10 },
            companyId: { type: "integer", example: 1 },
            status: { type: "string", example: "APPLIED" },
            monthlyPayUsd: { type: "number", example: 4500 },
            appliedAt: { type: "string", format: "date-time" },
          },
        },
        CreateApplicationDTO: {
          type: "object",
          required: ["companyId", "monthlyPayUsd"],
          properties: {
            companyId: { type: "integer", example: 1 },
            status: { type: "string", example: "APPLIED" },
            monthlyPayUsd: { type: "number", example: 4500 },
          },
        },
        UpdateApplicationDTO: {
          type: "object",
          properties: {
            status: { type: "string", example: "INTERVIEWING" },
            monthlyPayUsd: { type: "number", example: 5000 },
          },
        },
        PipelineEvent: {
          type: "object",
          required: ["type"],
          properties: {
            type: { type: "string", example: "TECHNICAL_SCREEN" },
            notes: { type: "string", example: "Passed first round" },
          },
        },
      },
    },
  },
  apis: ["./src/**/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);
