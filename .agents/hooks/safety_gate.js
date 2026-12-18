#!/usr/bin/env node

/**
 * PreToolUse Safety Gate Hook for SmartChef
 * Prevents accidental destructive commands while allowing normal development workflows.
 */

function main() {
  let chunks = [];
  let handled = false;

  function handle(raw) {
    if (handled) return;
    handled = true;

    let payload = {};
    try {
      if (raw) payload = JSON.parse(raw);
    } catch (_) {}

    const cmd = (payload.toolCall && payload.toolCall.args && payload.toolCall.args.CommandLine) || '';
    const lower = cmd.toLowerCase();

    // Block catastrophic patterns
    const dangerousPatterns = [
      /rmdir\s+\/s\s+\/q\s+[c-z]:\\/i,
      /rm\s+-rf\s+\//i,
      /format\s+[c-z]:/i,
      /drop\s+database/i
    ];

    for (const pat of dangerousPatterns) {
      if (pat.test(lower)) {
        const result = {
          decision: "deny",
          reason: "Execution blocked: Command matches dangerous system pattern."
        };
        process.stdout.write(JSON.stringify(result) + '\n');
        process.exit(0);
      }
    }

    // Allow standard commands
    const result = { decision: "allow" };
    process.stdout.write(JSON.stringify(result) + '\n');
    process.exit(0);
  }

  process.stdin.on('data', chunk => chunks.push(chunk));
  process.stdin.on('end', () => {
    handle(Buffer.concat(chunks).toString('utf8'));
  });

  // Fallback timer: if no stdin EOF received in 100ms, proceed with what we have
  setTimeout(() => {
    handle(Buffer.concat(chunks).toString('utf8'));
  }, 100);
}

main();

