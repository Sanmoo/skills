import { AfterAll, BeforeAll, setDefaultTimeout } from "@cucumber/cucumber";
import { startService, type RunningService } from "./service.js";

setDefaultTimeout(60_000);

let service: RunningService | undefined;

BeforeAll({ timeout: 120_000 }, async function () {
  service = await startService(process.env["E2E_ENTRY"] ?? "dist/main.js");
  process.env["E2E_BASE_URL"] = service.baseUrl;
});

AfterAll({ timeout: 60_000 }, async function () {
  await service?.stop();
});
