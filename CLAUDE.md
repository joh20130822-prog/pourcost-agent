# Pourcost

A Druve agent for cafes: costs every menu item from pasted ingredient prices and recipes, then writes advice on what to fix first. See README.md for the user-facing description and Druve listing copy.

## Commands

- `npm test`: unit tests (node:test, no API key needed)
- `npm run eval`: costs 6 real-world menus in `eval/menus/` and checks them to the cent against `eval/expected.json`. With `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` set, it also checks the model's advice. Reports go to `eval/results/` (gitignored).
- `npm run try`: runs `examples/sample-menu.txt` through `druve dev test`

Run both `npm test` and `npm run eval` after any change to parsing or costing.

## Structure

- `index.mjs` is the whole agent and **must stay one file**. Druve loads a single ESM file from a GitHub URL, so local imports would break it. The only import allowed is `@druve/cli/providers`.
  - Top half: the costing engine (units, line parsers, `parseInput`, `costMenu`, `numbersReport`, `allowedFigures`). It is pure and deterministic, with no model calls.
  - Bottom half: the agent layer (`buildPrompt`, `checkReply`, `verifyFigures`, `classifyFailure`, `handleMessage`).
- `test/agent.test.mjs` uses a fake OpenAI-compatible server (`provider: 'custom'`) to test the model path.

## Rules that make the product trustworthy

- **Code does all arithmetic; the model never does.** Every figure the advice may use must come from `allowedFigures`. If you add a new calculated number to the report, add it to `allowedFigures` too, or valid advice will be marked "check".
- **Never guess.** An unknown ingredient, an unclear pack size, a weight-vs-volume mismatch or a tied name match must produce an error on that item, not an assumption. Lines that can't be read go to `skipped` and are shown to the owner.
- **Failures still return the numbers.** Rate limits, outages and malformed replies return the full numbers table with an `Advice unavailable: \`code\`` line. 401/403 errors are rethrown so the customer can fix their key. The echo provider returns the numbers only.
- The owner's list is data. It's fenced in `<owners_list>` in the prompt; keep it that way.
- Model replies are capped at about 1024 tokens with no system prompt (a Druve constraint), so keep the prompt's format short (under 350 words).

## Conventions

- "oz" is resolved against the other side: fluid ounces when the ingredient is priced by volume, weight otherwise.
- Default targets: 25% for drinks and 35% for food (items under a food/pastry/bakery header). Suggested prices round up to the next 0.25.
- When a new messy input format turns up, add it as a menu in `eval/menus/` with hand-calculated costs in `eval/expected.json`, then add a regression test.
- User-facing text uses plain cafe language ("cost per cup", "profit per sale"), never jargon like COGS.
