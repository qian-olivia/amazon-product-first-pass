# Product-direction grouping

## Unit of analysis

Define one product direction as one exact second-round download unit. Every supporting ASIN in a direction must be suitable for the same niche-market export and substantially the same core-keyword query.

Use this decision order:

1. Source subcategory: require the same normalized `小类目`/`Small Category` value. Different values always create separate rows, even when titles and functions look similar.
2. Core function and purchase intent: require the same job-to-be-done and reason for purchase. Split different intents within the same subcategory.
3. Product form and mechanism: split materially different structures, operating mechanisms, or bundled solutions when they create different competitor sets.
4. Installation method: split suction, adhesive, screw-mounted, freestanding, over-door, tension-mounted, and other materially different installation methods when buyers search or compare them separately.
5. Use scenario: split materially different environments or occasions such as bathroom versus outdoor, household versus commercial, daily-use versus event-only, or adult versus classroom.

Category is a grouping boundary, not sufficient proof of sameness. Same subcategory permits comparison; it does not automatically authorize merging.

## Source-category handling

- Preserve the original subcategory text in the output column `细分类目`.
- For equality checks, trim leading/trailing whitespace, collapse repeated whitespace, and normalize line breaks without translating, shortening, or inferring another category.
- Treat a cell containing a hierarchical or multiline label as one source value unless the workbook provides separate category records or columns.
- Put blank values in `细分类目缺失/待确认`. Keep each uncertain niche separate unless title evidence is nearly identical; never merge it into a named subcategory.

## Merge test

Merge ASINs only when all answers are yes:

1. Is the normalized source subcategory identical?
2. Do the products solve the same core problem for the same buyer intent?
3. Would one precise product-direction name describe every ASIN without using a slash to join different products?
4. Would the user download the same niche-market report and substantially the same core-keyword data for every ASIN?
5. Are differences limited to size, color, pack count, material finish, or minor styling rather than mechanism or scenario?

If any answer is no or uncertain, split the ASINs. Prefer a narrow singleton direction over a broad misleading cluster.

## Output and QA

Add these columns to every candidate sheet:

- `细分类目`: exact source value;
- `产品方向`: narrow market-facing name;
- `分类依据`: concise `核心功能/购买目的；产品形态；安装方式；使用场景` statement;
- `支持ASIN`: only ASINs from that exact subcategory and niche;
- `第二轮下载`: exact niche-market and core-keyword package for this row.

Before export, assert that each direction has one unique normalized subcategory. Also scan for umbrella names that hide distinct reports, especially names joined by `/`, `及`, `与`, `用品`, `配件`, `工具`, or `装饰`; rewrite or split them when the terms represent different niches rather than synonyms.

## Examples

- Same `Utility Hooks`, but suction shower hooks and screw-mounted plant hooks: split because installation, scenario, core keywords, and competitor sets differ.
- Same `Hat Racks`, but cowboy-hat wall cradles and baseball-cap clip organizers: split because purchase intent and product form differ.
- Bear-proof trash-can lid locks appearing under different source subcategories: list as separate directions because the category boundary is mandatory, even if the functional niche is similar.
- Same subcategory, same function, with only 2-pack versus 4-pack or black versus bronze: merge when one market report covers both.
