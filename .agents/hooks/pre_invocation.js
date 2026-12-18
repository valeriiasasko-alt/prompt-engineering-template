#!/usr/bin/env node

/**
 * PreInvocation Hook for SmartChef
 * Injects ephemeral reminder into the agent context before the model runs,
 * guaranteeing adherence to core BRD constraints.
 */

function main() {
  const output = {
    injectSteps: [
      {
        ephemeralMessage: "[SmartChef Rules] Reminder: (1) All UI text and generated recipes must be in Ukrainian (uk-UA). (2) Vegan diet filter strictly excludes all meat, poultry, fish, eggs, dairy, and animal products. (3) Generation output must contain strictly 2-3 recipes in structured JSON schema."
      }
    ]
  };

  process.stdout.write(JSON.stringify(output) + '\n');
  process.exit(0);
}

main();

