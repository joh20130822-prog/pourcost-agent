# Pourcost

**Know what every drink really costs you.** Pourcost is a [Druve](https://druve.ai) agent for independent cafes. Paste what you pay for ingredients and what goes into each drink. Pourcost calculates the cost, cost % and profit of every item, shows the price that hits your target and what each fix is worth per week, then tells you what to change first.

Every number is calculated by code, not guessed by AI. The written advice is checked figure by figure against those calculations.

## Why cafes need it

Most independent cafes set prices by looking across the street, then absorb a year of milk, bean and cup increases without re-checking. Alternative milks, syrups and large sizes are where margin quietly leaks. Doing the maths properly means a spreadsheet with unit conversions nobody has time to build. Pourcost does it from a plain-text list in seconds.

## What you send

```
Target: 28%
Waste: 5%

INGREDIENTS
Espresso beans: $19.50 per 1 kg
Oat milk: $3.49 per 1 L
Whole milk: $4.20 per gallon
16oz cup + lid: $140 per case of 1000

MENU
Latte 12oz — $4.75 — 310/week: espresso beans 18 g, whole milk 9 oz, 12oz cup + lid
Oat latte 16oz — $5.50 — 180/week: espresso beans 18g, oat milk 360 ml, 16oz cup + lid

PASTRIES
Croissant — $3.75 — 120/week: croissant
```

It reads messy lists too: bullets, sub-bullets, no headers, `£`/`€`/`$`, "per case of 1000", "/ half gallon", "10ml x2", "sells 30/day", "Target margin: 72%".

## What you get

1. **Bottom line**: how the menu is doing against your target, and the biggest opportunity.
2. **Fix these first**: up to 4 changes, most money first (price, alt-milk upcharge, measured pours, supplier, size ladder), with the trade-offs.
3. **Keep an eye on**: items close to the line, and costs that drive many drinks.
4. **The numbers**: a table with every item's cost, cost %, profit per sale and biggest cost. Over-target items also get the price that hits the target, the cost cut that would do the same, and the extra profit per week and per year.
5. **Couldn't cost these** and **How I read your list**: anything it couldn't work out, said plainly.

See [examples/sample-menu.txt](examples/sample-menu.txt) for a full input.

## What it CAN do

- Cost every drink and food item from your own ingredient prices and recipes
- Convert units automatically: g/kg/oz/lb, ml/L/fl oz/quart/gallon, tsp/tbsp, items, dozens and cases
- Apply separate targets for drinks (default 25%) and food (default 35%), plus a waste allowance
- Show the price that hits your target (rounded up to the next 0.25) and the cost cut that would get you there instead
- Turn weekly or daily sales into the extra profit per week and per year
- Give a short, prioritised action plan in plain cafe language
- Check every money figure and percentage in the advice against the calculated numbers, and mark any that don't match
- Work with Anthropic, OpenAI, OpenRouter or a custom endpoint; the free echo provider returns the numbers on their own

## What it CANNOT do

- Guess missing information. An unknown ingredient, an unclear pack size or a weight-vs-volume mix (honey priced per lb but used in ml) is reported, not filled in.
- Read photos of invoices or menus, or connect to your POS or supplier accounts; it works from pasted text
- Know competitor prices, local demand or how customers will react to a price change
- Include labour, rent, energy or card fees; it covers ingredient and packaging cost only
- Handle tax: give prices the way you want them compared (with or without tax) consistently
- Convert between currencies or remember last month's costs

## Druve listing copy

- **Name:** Pourcost
- **Category:** Finance
- **Short description:** Paste your ingredient costs and recipes, and see what every drink really costs you, which ones lose money, and what to change first. Every number is calculated, not guessed.
- **Day to day:** Run it when a supplier price changes, before a menu or price update, when you add a seasonal drink, or once a month as a margin check. A typical session: paste the list, raise two prices, add an oat milk upcharge, re-run to confirm everything is on target.
- **How to use it:** Paste your ingredients with what you pay ("Oat milk: $3.49 per 1 L"), then your menu with each item's price and recipe ("Oat latte — $5.50: espresso beans 18g, oat milk 360 ml, cup"). Add a target ("Target: 28%") and weekly sales ("180/week") for the full picture.

## Develop

```bash
npm install
npm test          # 31 unit tests, no key needed
npm run eval      # 6 real-world menus, costs checked to the cent against hand calculations
npm run try       # run through Druve's dev runner
```

`ANTHROPIC_API_KEY=... npm run eval` also runs every menu through a real model and checks the advice format, invented figures, length, and that the prompt-injection menu didn't steer it.

The whole agent is one file, [index.mjs](index.mjs): the costing engine first, then the agent layer.
