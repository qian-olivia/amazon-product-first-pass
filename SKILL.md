---
name: amazon-product-first-pass
description: Use a SellerSprite or similar Amazon product-research Excel export to perform the first-pass, product-table-only screening of candidate products. Trigger when the user wants to screen many Amazon ASINs before downloading niche-market, keyword, trend, competitor-review, supplier, or full profit data. Deduplicate parents, apply editable price/demand/review/margin/age/logistics gates, retain $9.90-$15 products with a low-price warning, flag product risks, and group candidates into exact second-round download units without merging different source subcategories.
---

# Amazon product first pass

Use a single product export to find evidence that recent, low-review products are already selling. Treat the output as a shortlist for validation, never as a product-selection pass.

## Required tools

Use `spreadsheets:Spreadsheets` for workbook access and output. Load its runtime dependencies before running `scripts/first_pass.mjs`.

Copy the script into a writable temporary runner directory, link the loader-provided `node_modules` there, then run it with the loader-provided Node.js:

```bash
node scripts/first_pass.mjs "/absolute/path/Product-US-Last-30-days.xlsx" --output "/private/tmp/amazon-first-pass/result.json"
```

Replace `node` with the exact loader-provided Node path. Do not install spreadsheet packages or use `openpyxl`.

## Workflow

1. Confirm that the workbook contains product-level rows with `ASIN`, title, category, price, monthly sales, reviews, listing age, FBA fee or gross margin, and packaging data where available.
2. Run `scripts/first_pass.mjs`. If a required column is missing, report it; do not silently substitute unrelated fields.
3. Deduplicate by `父ASIN`; when it is blank, use `ASIN`. Retain the row with the highest estimated monthly sales per parent.
4. Apply the gates and scoring rules in `references/thresholds.md`. Never eliminate a product merely because its price is $9.90-$15.00 or because demand is strongly seasonal.
5. Review titles and categories manually. Remove obvious hard-risk products, downgrade uncertain products, and group candidates using `references/product-direction-grouping.md`.
6. Treat one product direction as one exact second-round download unit. Never merge ASINs whose original `小类目`/`Small Category` values differ. Within the same subcategory, merge only when core function and purchase intent match; use product form, installation method, and use scenario as secondary split signals.
7. Prefer product directions supported by multiple independent parents. Treat many nearly identical new listings as possible copycat entry or an emerging price war, not automatically as strong demand.
8. Return three groups: `优先进入第二轮`, `保留`, and `观察`. Include `细分类目`, representative ASIN, product direction, grouping basis, price, sales, reviews, gross margin, chargeable weight, score, evidence, risk, and next data to download.
9. Validate every merged direction before export: its supporting ASINs must have exactly one normalized nonblank source subcategory. Put blank subcategories in `细分类目缺失/待确认` and do not merge them with named subcategories.
10. State the data boundary prominently: product-table evidence does not establish market capacity, concentration, keyword demand, CPC, price stability, seasonality, actual sourcing profit, patent safety, or return causes.

## Second-round handoff

For each retained direction, request only one exact niche-market package. If two supporting ASINs require different niche-market exports or materially different core-keyword queries, split the direction before handoff.

Request:

- exact niche-market export;
- core-keyword or competitor reverse-keyword export;
- 12-24 month demand and price trend;
- candidate-specific cost, packaging and FBA inputs.

Leave competitor review mining until the direction passes market, keyword, trend, and preliminary profit validation unless the user asks otherwise.

## Output discipline

- Use `淘汰` only for a triggered hard gate or clearly disallowed risk.
- Use `观察` for missing logistics or variant data, suspicious estimates, a single-product spike, or unresolved functional risk.
- Label $9.90-$15 products `低价待利润验证` and strongly seasonal products `强季节待趋势验证`; neither label automatically downgrades an otherwise qualified product.
- Do not call an ASIN “successful” solely from estimated monthly sales.
- Do not infer market CR3/CR10, top-20 median sales, or category return rate from a product export.
- Do not use broad umbrella directions such as `厨房工具`, `收纳用品`, or `装饰品` when their ASINs would require different market reports.
- Preserve the source subcategory text in the output. Normalization may trim whitespace and line breaks for equality checks but must not replace it with an inferred category.
- Do not recommend ordering inventory from this pass.
