# Job Quote Builder

[Open calculator](https://job-quote-builder.humaneadage4096.chatgpt.site)

**Scenario** · Unit costs rise 10% (rounded up to cents). The comparison keeps all other inputs fixed and now reports the modeled profit and margin if the original minimum quote is honored, plus the price increase required to retain your target. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Pinned comparisons are temporary.

Turn labour, materials and overhead costs into a minimum pre-tax quote that meets your target profit margin.

The calculator treats your margin as a share of the selling price. Pin a quote and change the estimated hours to see how a longer job affects the price. Before locking a quote, check the built-in cost rise scenario. A 75 cost at a 25% target gives a quote of 100. After a 10% unit-cost rise, cost is 82.50 and the modeled margin at the held quote is 17.50%, below target. Restoring 25% requires 110 (an increase of 10). It is a model, not a prediction of actual job profitability.

## Gross margin calculation

A cost of 75 needs a quote of 100 to achieve a 25% margin. Adding 25% to cost would produce only a 20% margin.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Related work: Supplier Bid Comparison](https://github.com/lordprincebtc100-hub/supplier-bid-comparison) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## How to use it

Intended users are contractors and service firms. Add labour, materials and overhead as separate items. Enter the percentage of the final price you want left after these costs. Use one currency, before tax.

**Features** — Calculate each cost, total cost, minimum quote and gross profit. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Tax determination, contract signatures and invoice issuance. No account, cloud sync or third-party integration.

## Worked example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. Costs total 480. A price of 640 leaves 160, which is 25% of the selling price. Simply adding 25% to 480 would leave only a 20% margin.

The example passes when the headline reads **640.00**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Target margin (%) | 0.0 to 99.99, up to 2 decimal places |

| Row field | Input |
|---|---|
| Quantity or hours | 0.01 to 100000.0, up to 2 decimal places |
| Cost per unit | 0.0 to 100000.0, up to 2 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. A recalculation visits each row a bounded number of times. Runtime and report space grow linearly with the row count.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Line costs round to cents. The quote rounds up to protect the target. A 100% margin is invalid. A zero-cost job returns zero and has no defined margin. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

Review tax, exclusions and rounding before issuing a binding quote. See the [deployment, data handling and recovery checklist](RELEASE.md).
