// src/index.ts
import http, { IncomingMessage } from "http";
import { pool } from "./config/db";
import { ApplicationBase } from "./repositories/application.repository";
import { CompanyBase } from "./repositories/company.repository";
import {
  isCreateApplicationDTO,
  isCreateCompanyDTO,
  isPipelineEvent,
  isSortableApplicationField,
  getApplicationField,
  validateApplicationUpdate,
} from "./utils/type-guards";
import {
  UpdateApplicationDTO,
  ApplicationFieldMask,
  ApplicationStatus,
  FirstArg,
  SecondArg,
  RepoRowType,
} from "./types/domain";
import { handleSwaggerRequest } from "./swagger-ui";
import { enableCors } from "./utils/cors";

const appRepo = new ApplicationBase();
const companyRepo = new CompanyBase();

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", (err) => reject(err));
  });
}

const server = http.createServer(async (req, res) => {
  if (enableCors(req, res)) {
    return;
  }

  const rawUrl = req.url ?? "";
  const host = req.headers.host || "localhost";
  const parsedUrl = new URL(rawUrl, `http://${host}`);
  const pathname = parsedUrl.pathname;

  console.log(`Incoming: ${req.method} ${rawUrl}`);

  // Serve Swagger Docs & JSON before setting default JSON headers
  if (handleSwaggerRequest(pathname, res)) {
    return;
  }

  res.setHeader("Content-Type", "application/json");

  try {
    /**
     * @openapi
     * /companies/{id}:
     *   get:
     *     summary: Get a company by ID
     *     tags: [Companies]
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: integer
     *     responses:
     *       200:
     *         description: Company found
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 data:
     *                   $ref: '#/components/schemas/Company'
     *       404:
     *         description: Company not found
     */
    const companyMatch = pathname.match(/^\/companies\/(\d+)$/);
    if (req.method === "GET" && companyMatch) {
      const id: FirstArg<CompanyBase["findById"]> = Number(companyMatch[1]);
      type CompanyRow = RepoRowType<CompanyBase["findById"]>;
      const company: CompanyRow = await companyRepo.findById(id);
      if (!company) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Company not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: company }));
    }

    /**
     * @openapi
     * /companies:
     *   post:
     *     summary: Create a new company
     *     tags: [Companies]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/CreateCompanyDTO'
     *     responses:
     *       201:
     *         description: Company created
     *       400:
     *         description: Invalid company payload structure
     */
    if (req.method === "POST" && pathname === "/companies") {
      const parsedData = await readJsonBody(req);
      if (!isCreateCompanyDTO(parsedData)) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({ error: "Invalid company payload structure" }),
        );
      }
      const created = await companyRepo.create(parsedData);
      res.writeHead(201);
      return res.end(JSON.stringify({ data: created }));
    }

    /**
     * @openapi
     * /applications:
     *   get:
     *     summary: List all applications
     *     tags: [Applications]
     *     parameters:
     *       - in: query
     *         name: sortBy
     *         required: false
     *         schema:
     *           type: string
     *           enum: [id, monthlyPayUsd, appliedAt]
     *     responses:
     *       200:
     *         description: List of applications
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 data:
     *                   type: array
     *                   items:
     *                     $ref: '#/components/schemas/Application'
     *       400:
     *         description: Invalid sortBy field
     */
    if (req.method === "GET" && pathname === "/applications") {
      const sortBy = parsedUrl.searchParams.get("sortBy");

      if (sortBy !== null && !isSortableApplicationField(sortBy)) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error:
              "Invalid sortBy field. Allowed: id, monthlyPayUsd, appliedAt",
          }),
        );
      }

      type ApplicationRow = RepoRowType<ApplicationBase["findAll"]>;
      const applications: ApplicationRow[] = await appRepo.findAll();

      if (sortBy) {
        applications.sort((a, b) => {
          const valA = getApplicationField(a, sortBy);
          const valB = getApplicationField(b, sortBy);

          if (valA instanceof Date && valB instanceof Date) {
            return valA.getTime() - valB.getTime();
          }
          if (typeof valA === "number" && typeof valB === "number") {
            return valB - valA;
          }
          return String(valA).localeCompare(String(valB));
        });
      }

      res.writeHead(200);
      return res.end(JSON.stringify({ data: applications }));
    }

    /**
     * @openapi
     * /applications:
     *   post:
     *     summary: Create a new application
     *     tags: [Applications]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/CreateApplicationDTO'
     *     responses:
     *       201:
     *         description: Application created
     *       400:
     *         description: Invalid application payload
     */
    if (req.method === "POST" && pathname === "/applications") {
      const parsedData = await readJsonBody(req);
      if (!isCreateApplicationDTO(parsedData)) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({ error: "Invalid application payload" }),
        );
      }
      const created = await appRepo.create(parsedData);
      res.writeHead(201);
      return res.end(JSON.stringify({ data: created }));
    }

    /**
     * @openapi
     * /applications/{id}:
     *   get:
     *     summary: Get an application by ID
     *     tags: [Applications]
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: integer
     *     responses:
     *       200:
     *         description: Application found
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 data:
     *                   $ref: '#/components/schemas/Application'
     *       404:
     *         description: Application not found
     */
    const appMatch = pathname.match(/^\/applications\/(\d+)$/);
    if (req.method === "GET" && appMatch) {
      const id: FirstArg<ApplicationBase["findById"]> = Number(appMatch[1]);
      type ApplicationRow = RepoRowType<ApplicationBase["findById"]>;
      const application: ApplicationRow = await appRepo.findById(id);
      if (!application) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: application }));
    }

    /**
     * @openapi
     * /applications/{id}:
     *   delete:
     *     summary: Delete an application by ID
     *     tags: [Applications]
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: integer
     *     responses:
     *       200:
     *         description: Application deleted
     *       404:
     *         description: Application not found
     */
    if (req.method === "DELETE" && appMatch) {
      const id: FirstArg<ApplicationBase["deleteById"]> = Number(appMatch[1]);
      type DeletedRow = RepoRowType<ApplicationBase["deleteById"]>;
      const deleted: DeletedRow = await appRepo.deleteById(id);
      if (!deleted) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(
        JSON.stringify({ message: "Application deleted", data: deleted }),
      );
    }

    /**
     * @openapi
     * /applications/{id}/events:
     *   patch:
     *     summary: Add a pipeline event to an application
     *     tags: [Applications]
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: integer
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/PipelineEvent'
     *     responses:
     *       200:
     *         description: Event added
     *       400:
     *         description: Invalid event payload
     *       404:
     *         description: Application not found
     */
    const eventMatch = pathname.match(/^\/applications\/(\d+)\/events$/);
    if (req.method === "PATCH" && eventMatch) {
      const id: FirstArg<ApplicationBase["addEventBy"]> = Number(eventMatch[1]);
      const parsedData = await readJsonBody(req);
      if (!isPipelineEvent(parsedData)) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "Invalid event payload" }));
      }
      const eventPayload: SecondArg<ApplicationBase["addEventBy"]> = parsedData;
      const updated = await appRepo.addEventBy(id, eventPayload);
      if (!updated) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }
      res.writeHead(200);
      return res.end(JSON.stringify({ data: updated }));
    }

    /**
     * @openapi
     * /applications/{id}:
     *   patch:
     *     summary: Update application status and/or monthly pay
     *     tags: [Applications]
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: integer
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/UpdateApplicationDTO'
     *     responses:
     *       200:
     *         description: Application updated
     *       400:
     *         description: Invalid update payload
     *       404:
     *         description: Application not found
     */
    if (req.method === "PATCH" && appMatch) {
      const id: FirstArg<ApplicationBase["updateApplication"]> = Number(
        appMatch[1],
      );
      const parsedData = await readJsonBody(req);

      if (
        typeof parsedData !== "object" ||
        parsedData === null ||
        Array.isArray(parsedData)
      ) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({ error: "Request body must be a JSON object" }),
        );
      }

      const rawBody = parsedData as Record<string, unknown>;
      const mask: ApplicationFieldMask<UpdateApplicationDTO> = {
        status: "status" in rawBody,
        monthlyPayUsd: "monthlyPayUsd" in rawBody,
      };

      const candidate: UpdateApplicationDTO = {};
      if (mask.status && typeof rawBody.status === "string") {
        candidate.status = rawBody.status as ApplicationStatus;
      }
      if (mask.monthlyPayUsd && typeof rawBody.monthlyPayUsd === "number") {
        candidate.monthlyPayUsd = rawBody.monthlyPayUsd;
      }

      const validation = validateApplicationUpdate(candidate, mask);
      if (!validation.valid) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: validation.error }));
      }

      const updated = await appRepo.updateApplication(id, validation.data);
      if (!updated) {
        res.writeHead(404);
        return res.end(JSON.stringify({ error: "Application not found" }));
      }

      res.writeHead(200);
      return res.end(JSON.stringify({ data: updated }));
    }

    /**
     * @openapi
     * /activepipeline:
     *   get:
     *     summary: Get active pipeline applications joined with company names
     *     tags: [Analytics]
     *     responses:
     *       200:
     *         description: Active pipeline items
     */
    if (req.method === "GET" && pathname === "/activepipeline") {
      const activePipeline = await appRepo.getActivePipeline();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: activePipeline }));
    }

    /**
     * @openapi
     * /companyapplicationcounts:
     *   get:
     *     summary: Get application counts per company
     *     tags: [Analytics]
     *     responses:
     *       200:
     *         description: Company application counts
     */
    if (req.method === "GET" && pathname === "/companyapplicationcounts") {
      const companyApplicationCounts =
        await appRepo.getCompanyApplicationCounts();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: companyApplicationCounts }));
    }

    /**
     * @openapi
     * /aboveaveragepayapplications:
     *   get:
     *     summary: Get applications paying above the overall average
     *     tags: [Analytics]
     *     responses:
     *       200:
     *         description: Above-average paying applications
     */
    if (req.method === "GET" && pathname === "/aboveaveragepayapplications") {
      const averagePayApp = await appRepo.getAboveAveragePayApplications();
      res.writeHead(200);
      return res.end(JSON.stringify({ data: averagePayApp }));
    }

    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Route not found" }));
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "INVALID_JSON") {
      res.writeHead(400);
      return res.end(JSON.stringify({ error: "Malformed JSON body" }));
    }
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: string }).code === "23503"
    ) {
      res.writeHead(400);
      return res.end(
        JSON.stringify({ error: "Referenced companyId does not exist" }),
      );
    }
    console.error("Server error:", err);
    res.writeHead(500);
    return res.end(JSON.stringify({ error: "Internal server error" }));
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Swagger Docs available at http://localhost:${PORT}/docs`);
});

const shutdown = async () => {
  console.log("Shutting down server...");
  server.close(async () => {
    console.log("HTTP server closed.");
    await pool.end();
    console.log("Database pool closed.");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
