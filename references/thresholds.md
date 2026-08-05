# First-pass thresholds

## Hard quantitative gates

| Metric | Default | Treatment |
|---|---:|---|
| Conservative sale price | `< $9.90` | Eliminate |
| Estimated monthly sales | `< 200` | Eliminate |
| Review count | `> 200` | Eliminate |
| SellerSprite gross margin | `< 35%` | Eliminate when present |
| Listing age | `> 365 days` | Eliminate for a new-entry proof workflow |
| Chargeable weight | `> 3.00 lb` | Eliminate by default |
| Variant count | `>= 5` | Eliminate; retain only products with 0-4 variants |

If gross margin, dimensions, package weight, or variant count is missing, retain as `观察/数据不完整`; do not convert missing data to zero or silently eliminate it.

`SellerSprite gross margin` is normally price after referral fee and FBA fulfillment fee. It is not actual gross or net profit because it excludes sourcing, head freight, advertising, returns, storage, discounts and other costs.

`Chargeable weight = MAX(package actual weight, package L × W × H ÷ 139)` using pounds and inches. Use another divisor only when the user supplies the applicable carrier or Amazon rule.

## Quantitative score

| Dimension | Rule | Score |
|---|---|---:|
| Price | $9.90-$15.00 | 1 |
| Price | $15.01-$25.00 | 3 |
| Price | $25.01-$35.00 | 2 |
| Price | >$35.00 | 1 |
| Monthly sales | 200-299 / 300-499 / 500-999 / ≥1000 | 1 / 2 / 3 / 4 |
| Reviews | 0-10 / 11-30 / 31-100 / 101-200 | 4 / 3 / 2 / 1 |
| Gross margin | 35%-54.99% / 55%-64.99% / ≥65% | 1 / 2 / 3 |
| Chargeable weight | ≤0.75 / ≤1.50 / ≤3.00 lb | 3 / 2 / 1 |
| Listing age | ≤90 / 91-180 / 181-365 days | 2 / 1 / 0 |

The maximum score is 19. Use score only to order review work:

- `≥15`: quantitative priority candidate;
- `11-14`: retain for manual review;
- `<11`: observe or eliminate depending on the triggered gates;
- any $9.90-$15 product: retainable, but label `低价待利润验证` regardless of score; do not downgrade it solely for this label.

Manual risks can downgrade any quantitative tier.

## Risk treatment

### Default hard exclusions

- obvious unauthorized entertainment, sports, character or branded merchandise;
- powered/electrical products, batteries and chargers;
- baby or young-child products;
- dangerous goods, liquids, powders, fragrance chemicals, repellents and open-flame products;
- obvious fragile glass, ceramic, mirror or crystal products;
- medical, therapeutic or regulated performance claims outside the user's current capability.

### Retain but flag

- exact-fit accessories: verify model coverage, dimensional tolerance, trademark wording and mistaken-purchase risk;
- food-contact products: verify applicable material and migration documentation plus odor, cleaning and temperature behavior;
- suction, adhesive, sealing and leak-proof products: verify functional failure and likely return rate;
- `304`, `titanium`, `food grade`, heat-resistance or load-bearing claims: verify supplier reports and destructive tests;
- textiles: verify dimensions, color, shrinkage, odor and volume weight;
- titles containing `patent`, `patent pending`, or a distinctive mechanism: run patent review before progressing;
- strongly seasonal or event-only products: retain in their quantitative tier when all other gates pass, label `强季节待趋势验证`, and require a 12-24 month trend check in round two;
- one ASIN with exceptional estimated sales but no peer evidence: treat as an outlier until the niche-market export confirms breadth.

## Required second-round data

The first pass must identify the next evidence needed rather than pretending it is already known:

1. Niche-market file: capacity, price distribution, concentration, newcomer breadth and return rate.
2. Keyword file: search volume, purchase rate, CPC, click/conversion concentration and traffic breadth.
3. Trend file: 12-24 month demand, price and BSR history.
4. Profit inputs: actual sourcing, head freight, packaging, referral fee, FBA, advertising, returns, storage and discount assumptions.
