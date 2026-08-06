import { createApp } from "./app";
import { config } from "./config";
import { syncRuleCatalog } from "./modules/rules/ruleService";

async function main() {
  await syncRuleCatalog();
  const app = createApp();
  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`PVIP API listening on port ${config.port}`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start server:", err);
  process.exit(1);
});
