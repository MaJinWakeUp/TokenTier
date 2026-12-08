# TokenTier

TokenTier is a price-aware comparison of current AI models and consumer plans.
It combines scenario tier lists, standard API token rates, and transparent
subscription-to-API spend estimates.

## Ownership and independence

TokenTier is an independent project created and maintained by Jin Ma. It is not
affiliated with or endorsed by the AI providers listed on the site. Product
names and trademarks belong to their respective owners. The source code is
available under the MIT License.

## What it compares

- Daily use, easy/medium/hard coding, research, paper writing, and innovation
- Standard input, cached-input, and output prices in USD per 1M tokens
- Estimated per-call and monthly API spend from disclosed token profiles
- Consumer subscription prices and their theoretical API-cost equivalents

The equivalence figures are economic comparisons, not provider quotas or API
credits. Each record carries its own official source and verification date;
temporary, threshold, and volatile prices are labeled in the interface.

## Workload profiles

Each scenario in `data/scenarios.json` describes a typical month of one kind of
work with four numbers, and explains them in a `rationale` field the site shows:

| Profile | Tokens in / out | Calls / month | Input from cache |
| --- | --- | --- | --- |
| Daily use | 1,500 / 700 | 400 | 20% |
| Easy coding | 6,000 / 1,200 | 500 | 45% |
| Medium coding | 25,000 / 3,500 | 900 | 60% |
| Hard coding | 90,000 / 6,000 | 1,500 | 75% |
| Research | 60,000 / 4,000 | 200 | 25% |
| Writing | 4,000 / 3,000 | 300 | 25% |
| Innovation | 12,000 / 5,000 | 150 | 30% |

The cache share matters as much as the token counts and was previously ignored
by the cost model: an agent that resends a stable repo prefix pays the cached
rate for most of its input, so charging full input rates overstated the cost of
exactly the workloads the site is most used for. A plan that publishes its own
cache behaviour overrides the profile. Every number is an editable starting
point, and the Recommend view exposes all four.

## Which model a plan is judged on

A subscription is access to a set of models, not to one model, so judging every
plan by a single fixed reference misstates both what it can do and how far it
goes. Each plan lists every model it includes, and each scenario picks the
**cheapest model on the plan that clears that scenario's capability bar** and
holds the workload's tokens. A plan that publishes a different monthly dollar
cap per model is the exception: it is judged on the eligible model whose cap
buys the most calls. That model then supplies the plan's capability score, its
capacity estimate and its tier, and the interface names it (`via
MiniMax M3.1 Flash`) wherever a plan number is shown.

The effect is largest where a plan spans a wide price range. OpenCode Go's
daily-use card is GLM-5.3-Flash at its $60 cap, about 111,000 calls. Hard
coding misses that model, so the plan is judged on DeepSeek V4.1 Flash at its
$100 cap, about 3,500 calls against a 1,500-call profile. Both cards stay
conditional, because the allowance is also capped on a five-hour window and a
weekly window.

A plan whose models all fall below a scenario's bar is off that board, and the
reason names its closest miss.

Rosters verified from each plan's own documentation: OpenCode Go, ChatGPT Plus
and Pro, the three GLM Coding plans, the four Google AI plans, and the three
Cursor plans. The remaining plans — Claude Pro and Max, the SuperGrok tiers, the
Kimi memberships, and OpenCode Zen — still carry a single model, because their
providers do not publish a per-plan model matrix on a page we could read. That
is the pre-existing behaviour, not a regression, and it is the next thing to
verify.

## What the recommendation reports

Capability is a gate, so cost-minimising alone always returns the cheapest model
that clears the bar — an answer that never changes with the workload. The view
therefore reports a frontier of three answers and lets the reader pick which one
is compared against the plans:

- **Lowest cost** — cheapest model that clears the bar.
- **Best in budget** — highest scored model whose monthly spend fits the budget.
- **Most capable** — highest scored model that clears the bar, budget aside.

Plans are not scored against models on a blended number. A plan is only ever
recommended when three things are true at once: a model it offers clears the
capability bar, its published allowance can be shown to cover the requested
volume for a whole month, and its price fits the budget. A plan that fails any
of the three is listed under **Conditional or unmeasurable plans** with the
reason, rather than promoted with a discount or hidden.

The access requirement — any surface, direct API, chat app, or coding client —
is a hard filter, not a preference. Asking for a coding client never returns a
chat-only plan, and asking for a direct API never returns a subscription that
does not expose one.

When nothing qualifies, the page says so and names the constraint to relax. It
never falls back to the nearest option that does not fit.

## How tiers are decided

Tiers are derived, never hand-graded. Two independent judgements are kept apart:

1. **Can it do the work?** Every scenario in `data/scenarios.json` declares a
   minimum score on an external capability index — currently the
   [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/),
   a 0–100 composite of nine published evaluations. A model must clear that bar
   and hold the scenario's tokens in its context window to appear on the board.
   The bar is absolute, because "can it do this task" has a fixed answer.
2. **Is it worth the money?** Among the options that cleared the bar, S/A/B/C/D
   are assigned by curving: the qualifying population is ordered by cost and cut
   at the proportions in `data/scenarios.json` (`tierCuts`, currently even
   quintiles). Options that cost exactly the same always share a letter, and the
   curve is taken over every qualifying option, so filtering or searching the
   table never moves a letter.

   Models are ordered by per-call cost and plans by monthly price. A plan is
   ranked on price whether or not its published quota can be shown to cover the
   profile, so most of the market is visible rather than only the few plans whose
   quota converts; each card says when its capacity is under the volume, capped
   on a shorter window, or unproven. The recommendation is stricter and
   unchanged: it names a plan only when the allowance is verified, sufficient
   and within budget.

   The one exception is a price floor: **subscriptions under $10 a month are not
   listed.** Every one of them metered its AI access by a relative limit rather
   than a quota that converts, and the usage they actually deliver sits far below
   what their position on a price-ordered board implies. A card that ranks first
   on price and cannot be shown to cover any of the volume misleads more than it
   informs, so the floor removes them rather than ranking them with a caveat.
   This is a deliberate exception to the "rank it and label it" rule above, and
   it costs the board its entry tier.

   Each scenario also declares a `planPriceCap` — the most a reader doing that
   kind of work would plausibly pay for a subscription. Plans above it are
   listed with that reason instead of being ranked, so a daily-use board is not
   dominated by $200 tiers bought for something else:

   | Scenario | Ceiling |
   | --- | --- |
   | Daily use, easy coding | $30 |
   | Medium coding, paper writing | $100 |
   | Hard coding, research, innovation | $200 |

   The ceiling bounds the board only. Recommend uses the budget the reader
   enters, so a plan above the board's ceiling is still priced there for someone
   who says they will spend that much.

   This replaced fixed cost-ratio bands (S within 1.25x of the cheapest, A within
   2x, B within 4x, else C). Those bands had a real advantage — a letter meant
   the same multiple of the cheapest price in every scenario — but one unusually
   cheap model was enough to push every other option past the last band. On
   medium coding that left a populated S, an empty A and B, and thirteen models
   in C, which tells a reader nothing. The curve trades the absolute reading for
   a board that always distinguishes: a letter is now a rank, so adding or
   removing an option can move an unchanged one by a letter.

Consequences worth knowing:

- Each threshold records an **anchor model** and a rationale. The anchor is what
  makes the number re-derivable: when Artificial Analysis rebases the index, read
  the anchor's new score and move the bar to match. A bare number could not be
  audited or re-derived.
- Every score records the **index version** it was read under. Scores from
  different versions are not comparable, and `models:validate` refuses a catalog
  that mixes them.
- The board prints only the letters it can fill. When a scenario qualifies fewer
  options than there are letters, the letters are used from S downward rather
  than leaving a gap in the middle.
- `capability: null` is a deliberate third state. The model is listed and priced,
  but it receives no tier and is shown as *not independently scored* rather than
  silently passing or silently disappearing.
- Capability scores are published by Artificial Analysis and reproduced with
  attribution and a per-model source link. They are not our measurements. Check
  their terms before reusing the column elsewhere.
- Artificial Analysis also publishes Coding Agent and Agentic indices as separate
  leaderboards, but not per model on the model pages. Every scenario therefore
  gates on the headline index today; each coding and agentic scenario records the
  `preferredMetric` it should switch to once per-model values are published.

## Data files

| File | Holds |
| --- | --- |
| `data/api-models.json` | API models: token rates, context window, capability score, sources |
| `data/plans.json` | Consumer plans: price, quota evidence, credit formulas, the models each plan includes |
| `data/scenarios.json` | Scenario token profiles, capability bars, anchors, plan price ceilings, tier curve cuts, ranking weights |

`npm run models:validate` validates all three together and prints how many
models clear each scenario bar. The files only make sense as a set, so the
validator enforces the joins between them:

- every id in a plan's `modelIds` must exist in the model catalog, so retiring a
  model cannot silently empty the plans that derive their numbers from it;
- a credit-metered plan must publish multipliers for every model it offers,
  because providers set them per model and a missing set makes that model's
  capacity uncomputable;
- every scenario anchor must be a catalog model that clears its own threshold;
- coding thresholds must not ask less of harder work;
- no scenario may admit fewer than three models — a bar that admits almost
  nothing is a data error, not a strict standard.

### How fresh the numbers are

Validation checks shape; a record can be perfectly formed and six weeks out of
date. `models:validate` therefore closes with a freshness block listing every
dated record past 30 days, worst first. Model prices, capability scores and plan
records are counted separately because they age independently.

```bash
npm run models:validate                 # reports; never blocks a build
npm run models:validate -- --max-age=30 # exits non-zero while anything is older
```

The site reports the same thing rather than rounding it off. The header's
"Updated" date is the newer of the two catalog files — what the page claims —
but its freshness dot turns amber on the **oldest record behind that claim**, and
the tooltip names that record's date. In the price book, a row whose
`verifiedAt` lags the catalog date by more than 30 days is marked *verified
&lt;date&gt;*; rows within the window say nothing, because freshness is only
worth a reader's attention when it is bad. The details panel shows the
verification date for a model's rates and a plan's terms, not only for its
capability score.

Record age is measured against the catalog's own update date rather than the
clock, so the same page renders identically on the server and in the browser.
The CLI measures against today, because a maintainer is asking a different
question.

## Refresh the API model catalog

API models live in `data/api-models.json`. To add one later, create a JSON file
containing one complete model record (or an array of records), then preview and
apply it:

```bash
npm run models:update -- add ./new-model.json --dry-run
npm run models:update -- add ./new-model.json
```

Use `update` instead of `add` to replace an existing record. Each record must
include its official source, verification date, token rates, context window,
and a `capability` block (or an explicit `null`). The updater validates all
three data files and will not scrape or guess provider or index data — a human
reads the published number and pastes it in.

```bash
npm run models:update -- update ./updated-model.json
npm run models:validate
```

The page automatically picks up the refreshed model count, provider filters,
tier lists, recommendations, cost list, price book, source links, and update
date. Only one write runs at a time. If an updater is force-terminated and
leaves `data/api-models.json.lock`, confirm no update is still running, delete
that stale lock file, and retry.

## Catalog changes, December 7 2026

- **MiniMax M4** joins the API catalog at $0.80 input / $0.05 cached read / $3.10 output per 1M tokens, with 1M context and a max-effort Intelligence Index v5.0.2 score of **47**. MiniMax still serves M3 and M3.1 Flash. MiniMax's direct API guide does not specify a maximum output for M4. [Pricing](https://platform.minimax.io/docs/pricing/overview), [model guide](https://platform.minimax.io/docs/guides/text-generation), [benchmark](https://artificialanalysis.ai/models/minimax-m4).
- **Qwen4-35B-A3B** costs $0.06 / $0.003 / $0.36 per 1M tokens on Singapore International, with 1M context, a documented 983K input limit and 256K output limit in thinking mode. Its xhigh score is **25**. [Alibaba model terms](https://www.alibabacloud.com/help/en/model-studio/qwen4-35b-a3b), [benchmark](https://artificialanalysis.ai/models/qwen4-35b-a3b).
- **GLM-5.4** now has a verified max-effort score of **42**. It becomes the working model on all GLM Coding tiers for medium and hard coding, research, and innovation, where its published credit multipliers are lower than GLM-5.3's. [Benchmark](https://artificialanalysis.ai/models/glm-5-4), [credit terms](https://docs.z.ai/devpack/overview).
- M4 joins MiniMax Go, Explore, and Build, alongside M3.1 Flash. On these plans, M4 uses the shared weekly allowance and M3.1 Flash also counts against the five-hour window. New **M Plan Scale** is $200/month with 11.5× Go usage and a weekly limit for both models. MiniMax does not publish an absolute allowance. [M Plan pricing](https://www.minimax.io/m-plan), [roster](https://platform.minimax.io/docs/m-plan/intro), [usage rules](https://platform.minimax.io/docs/m-plan/usage-rules).
- OpenCode Go and Go Plus add M4 at $15/$60 monthly model caps. Zen adds MiniMax M3 and Kimi K3.1 Pro and removes Gemini 3.1 Pro, which OpenCode deprecated on November 17. The upstream Gemini 3.1 Pro Preview API row remains. [Go roster](https://opencode.ai/inference/go/v1/models), [Zen roster and lifecycle](https://opencode.ai/docs/console/models/), [Google lifecycle](https://aistudio.google.com/docs/deprecations).

The catalog has **56 models, 41 scored, and 45 plans**. Qwen4-35B-A3B becomes the cheapest qualifying API for daily use and easy coding. Muse Ember stays cheapest for the other five presets and Fable 5.2 remains the most capable for all seven. MiniMax's Go, Explore, Build, and Scale plans use M4 and enter A, B, C, and D respectively for hard coding, research, and innovation. This shifts ChatGPT Plus and Claude Pro from A to S and GLM Coding Max from C to D on those boards. OpenCode Go and Go Plus keep their previous working models. The strict freshness audit still flags 24 historical records.

## Catalog changes, December 3 2026

Added **GLM-5.4** at $1.40 input / $0.26 cached / $4.40 output per 1M tokens and **GLM-5.3-FlashX-Legal** at $0.37 / $0.075 / $1.25. Both have 1M context, 128K maximum output, and no verified Intelligence Index v5.0.2 score. [Z.ai pricing](https://docs.z.ai/guides/overview/pricing), [GLM-5.4 limits](https://docs.z.ai/guides/llm/glm-5.4), [FlashX-Legal limits](https://docs.z.ai/guides/vlm/glm-5.3-flash).

GLM-5.4 joins all three GLM Coding tiers at 4.6 / 1.1 / 16 credit multipliers. Weekly and five-hour pools stay the same. The temporary GLM-5.3-Flash discount through December 24 is noted alongside the standard estimate. FlashX-Legal is absent from the published Coding Plan roster. [Z.ai Coding Plan](https://docs.z.ai/devpack/overview).

OpenCode Go and Go Plus add GLM-5.4 at $15 and $60 monthly model caps. Argon's caps fall from $30/$120 to $15/$60. Zen drops Kimi K2.7 Code. Kimi still serves eligible existing API users, and Grok Build still lists the model. [Go roster](https://opencode.ai/inference/go/v1/models), [Zen roster](https://opencode.ai/inference/v1/models), [Kimi model list](https://platform.kimi.ai/docs/models), [Grok Build roster](https://docs.grok.com/build/agents-window/models-and-pricing).

GPT-5.6 Sol's November promotion ended. The direct API is $5 / $0.50 / $30 per 1M tokens, or $10 / $1 / $45 for prompts above 272K. Its inclusive 922,000-token input ceiling stays fixed. Zen separately lists the previous rates. [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [model limits](https://developers.openai.com/api/docs/models/gpt-5.6-sol), [Zen rates](https://opencode.ai/inference/v1/models).

Google's Argon and Carbon introductory prices ended December 1. Their standard rates are already the catalog rates. Argon is deprecated and will route to Carbon on December 15, so the catalog keeps Argon while it is still served and records the transfer date. Mistral deprecated Codestral on November 30 and schedules retirement for December 31 with no named alternative. Its last published rates remain visible with the lifecycle notice. [Google changelog](https://aistudio.google.com/docs/changelog), [Google deprecations](https://aistudio.google.com/docs/deprecations#gemini-4-models), [Mistral lifecycle](https://docs.mistral.ai/models).

Grok Build's current and legacy plan pages replace the redirected Cursor documentation links. Legacy prices and the two-pool structure are confirmed, while exact historical allowance amounts retain their earlier verification dates. Mistral Large 4 pricing was reverified. [Grok Build plans](https://docs.grok.com/build/agents-window/models-and-pricing), [legacy plans](https://docs.grok.com/build/agents-window/account/pricing/legacy-cursor-plans), [Mistral pricing](https://docs.mistral.ai/inference/pricing).

The catalog contains **54 models, 38 scored, and 44 plans**. Existing API tiers, working models, plan placements and preset API winners stay fixed across all seven scenarios. The strict 30-day check still flags 24 records, including older plan terms and Mistral Large 3's historical price. Current sources do not restate those values.

## Catalog changes, November 30 2026

Added four active StepFun API offerings from [the official pricing table](https://platform.stepfun.ai/docs/en/guides/pricing/details) and [model overview](https://platform.stepfun.ai/docs/en/guides/models/overview):

| Model | Input / cached / output per 1M | Context |
| --- | --- | --- |
| Step 5 | $1.00 / $0.10 / $2.70 | 1M |
| Step 3.7 Flash | $0.20 / $0.04 / $1.15 | 256K |
| Step 3.5 Flash | $0.10 / $0.02 / $0.30 | 256K |
| Step 3.5 Flash 2603 | $0.10 / $0.02 / $0.30 | 256K |

The three Flash models remain unscored on Intelligence Index v5.0.2. Their linked individual model cards return 404, so no maximum output is inferred. The provider still offers them; Artificial Analysis's older-model labels are not an upstream retirement notice.

Added **Step Flash Pro ($29/month, 8,000M Credits)** and **Step Flash Max ($59/month, 20,000M Credits)** with all five supported text models, including Step 5 and Step 5 Preview. [The November 24 tier notice](https://platform.stepfun.ai/docs/en/announcements/step-plan-tier-adjustment) distinguishes current Max from the earlier 40,000M version. [The plan overview](https://platform.stepfun.ai/docs/en/step-plan/overview) gives only an approximate $1 ≈ 7M Credits conversion; without a verified per-model token deduction formula, capacity stays unknown. Credits reset monthly, do not roll over, and apply to the separate Step Plan endpoint. Flash Plus at $9.99 remains below the $10 floor. The earlier Max price is not restated, so no historical tier is invented. Multi-seat Go Teams is outside the existing individual-workload comparison.

[OpenCode's current Go API](https://opencode.ai/inference/go/v1/models) drops Kimi K2.7 Code. It leaves Go and Go Plus and their allowance maps, while remaining in Zen and Kimi's own plans. No upstream retirement is claimed. Every other stored Go cap is unchanged. The Go API now prints Argon's standard $4 / $0.20 / $20 rates without a dated discount; its former promotional note is removed. Google's own introduction and Zen's dated discount still run through November 30.

[Step 5](https://platform.stepfun.ai/docs/en/guides/models/step-5.md) has a 64K maximum output and scores **40** on [Intelligence Index v5.0.2](https://artificialanalysis.ai/models/step-5). Step 5 Preview remains a separate API and Step Plan offering with its [own score of 29](https://artificialanalysis.ai/models/step-5-preview). The [OpenCode Go API](https://opencode.ai/inference/go/v1/models) now lists Step 5 in place of Preview with the same $15 Go and $60 Go Plus caps.

The catalog now contains **52 models, 38 scored, and 44 plans**. Step 5 clears every scenario bar and becomes the working model for both Step plans. Flash Pro ranks A and Max ranks B on hard coding, research and innovation, where Kimi Max shifts B→C as the curve expands. Flash Pro ranks C on daily use/easy coding and A on medium coding/writing. Flash Max exceeds the $30 cap on daily use/easy coding and ranks C on medium coding/writing. Capacity remains unknown for both plans. Compared with the November 26 catalog, Google AI Pro and Meta One Premium rise B→A on daily use/easy coding and A→S on medium coding/writing, while Muse Code Power rises C→B on medium coding/writing. Scenario profiles and bars, prior API tiers, Go working models and preset API winners stay fixed. Twenty-two unresolved freshness records retain their original dates; the strict 30-day audit remains failing for the previously documented evidence gaps.

## Catalog changes, November 26 2026

Added **[Kimi K3.1 Pro Highspeed](https://www.kimi.ai/resources/kimi-k3-1-pro-pricing)** at $4 input / $0.20 cached input / $20 output per 1M tokens, with a 1,048,576-token window. Its cache-hit rate equals standard K3.1 Pro's; regular input and output cost twice as much. It remains unscored rather than borrowing the standard model's benchmark. Pro, Max and Ultra memberships, plus the corresponding legacy coding tiers, gain the verified Highspeed roster entry. Their limits and prices do not change. [The official Kimi Code membership guide](https://www.kimi.com/code/docs/en/kimi-code/membership.html) supplies the legacy access and context mapping.

Rebased all 31 existing scored models together to [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/models), which now uses Terminal-Bench 4.1. Recorded effort variants are preserved; GLM-5.3-Flash's previously unnamed benchmark is now explicitly labeled max by its source. Six previously unscored rows gain published scores:

| Model | Variant | Index v5.0.2 |
| --- | --- | --- |
| [Claude Opus 5](https://artificialanalysis.ai/models/claude-opus-5) | max | 44 |
| [GPT-6 Sol](https://artificialanalysis.ai/models/gpt-6-sol) | max | 44 |
| [GPT-5.6 Terra](https://artificialanalysis.ai/models/gpt-5-6-terra) | max | 32 |
| [Grok 4.6](https://artificialanalysis.ai/models/grok-4-6) | xhigh | 31 |
| [GPT-5.6 Luna](https://artificialanalysis.ai/models/gpt-5-6-luna) | max | 24 |
| [Kimi K3](https://artificialanalysis.ai/models/kimi-k3) | low | 17 |

Kimi K3's max-effort score is unpublished; the row explicitly records low effort and clears none of the scenario bars. Existing scores change for DeepSeek V4.1 Flash (33→32), Haiku 5.5 (36→37), Argon (50→51), and Kimi K3.1 Pro (46→47). The four anchor scores stay fixed, so every scenario bar and anchor gap stays fixed too.

There are now 48 model records, 37 scored. Qualifying populations change from 31 to 36 on daily use and easy coding, 26 to 30 on medium coding, 23 to 26 on hard coding, research and innovation, and 29 to 33 on writing. Muse Ember remains the cheapest qualified API and Fable 5.2 the most capable on every preset. The larger curve moves some existing letters: Kimi K3.1 Pro moves C→B and Fable 5.2 C→D on hard coding, research and innovation. Plan price tiers stay fixed. The X Subscription plans now use Grok 4.6 on daily use, easy/medium coding and writing: it clears those bars and ties 4.7 on price, so the existing ID tie-break chooses it. Harder scenarios still use 4.7.

**Grok Build 0.1 is retired.** [The upstream release notes](https://docs.x.ai/developers/release-notes) confirm its API end of life on November 19. Its stable ID and last published rates remain as a legacy record, with Grok 4.7 as the catalog alternative, and it leaves Zen's verified current roster. [OpenCode's public model API](https://opencode.ai/inference/v1/models) still advertises the old ID; that conflicting listing is documented rather than treated as proof of current upstream access.

**Codestral's current alias is v25.08 with 128K context**, correcting 256K from [the official model page](https://docs.mistral.ai/models/codestral-25-08). The [pricing table](https://docs.mistral.ai/inference/pricing) no longer prints a separate cached-input rate. The $0.03 cache rate stays, now explicitly derived from [Mistral's 10% cache-hit billing rule](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) applied to $0.30 input, rather than described as a printed model-specific price.

[OpenCode's Go model API](https://opencode.ai/inference/go/v1/models) now gives standard Kimi K3.1 Pro $60/month on Go and $120/month on Go Plus, replacing $15/$60. All other stored model caps were checked and remain the same; usage still shares the allowance with 20% five-hour and 50% weekly limits. No scenario profiles, ranking rules, plan price floors or dependencies change.

The stale Kimi K2.7 Code and K3.1 Pro prices were reverified from official pages. Twenty-two other old records retain their earlier dates: GLM Pro/Max dollar prices remain inaccessible in the public subscription page, while legacy plan prices or quota amounts are not restated in the pages checked. The strict 30-day freshness check still fails; those terms are not claimed freshly verified. GLM-5.4 still has no published standard API price, so its Coding Plan access remains in notes rather than an invented API row.

## Catalog changes, November 23 2026

Added **[GLM-5.3-FlashX](https://docs.z.ai/guides/vlm/glm-5.3-flash)** at the [published API rates](https://docs.z.ai/guides/overview/pricing) of $0.37 input / $0.075 cached input / $1.25 output per 1M tokens, with a 1M context window and 128K maximum output. It remains unscored and is not included in GLM Coding plans. [GLM-5.4 is included on every Coding tier](https://docs.z.ai/devpack/overview), with credit multipliers of 4.6 / 1.1 / 16 rather than GLM-5.3's 6.9 / 1.7 / 24. The shared credit pools are unchanged. The plan notes record that access; an API model row is deferred because Z.ai has not published its API token rates or exact model limits.

Rebased all 22 existing scored models together onto [Artificial Analysis Intelligence Index v5.0.1](https://artificialanalysis.ai/models), preserving each effort variant. The four scenario anchors keep their previous scores, so all seven bars and their anchor gaps remain unchanged. Nine existing models now have comparable scores:

| Model | Variant | Index v5.0.1 |
| --- | --- | --- |
| [Claude Fable 5.2](https://artificialanalysis.ai/models/claude-fable-5-2) | max | 65 |
| [GPT-6.2 Astra](https://artificialanalysis.ai/models/gpt-6-2-astra) | max | 62 |
| [Gemini 4 Neon](https://artificialanalysis.ai/models/gemini-4-neon) | high | 60 |
| [GPT-6.2 Sol](https://artificialanalysis.ai/models/gpt-6-2-sol) | max | 57 |
| [Gemini 4 Hydrogen](https://artificialanalysis.ai/models/gemini-4-hydrogen) | high | 51 |
| [Qwen4-Max](https://artificialanalysis.ai/models/qwen4-max) | published variant | 43 |
| [Muse Ember](https://artificialanalysis.ai/models/muse-ember) | max | 36 |
| [GLM-5.3-Flash](https://artificialanalysis.ai/models/glm-5-3-flash) | published variant | 28 |
| [MiniMax M3](https://artificialanalysis.ai/models/minimax-m3) | published variant | 19 |

There are now 47 models, 31 scored. Qualifying model counts change from 22 to 31 on daily use and easy coding, 19 to 26 on medium coding, 16 to 23 on hard coding, research and innovation, and 21 to 29 on writing. Muse Ember replaces Haiku 5.5 as the cheapest qualified API on every preset; Fable 5.2 replaces Carbon as the most capable. Google plans use Hydrogen, Muse Code plans use Ember, and Go and GLM Coding use GLM-5.3-Flash on daily use, easy coding and writing. Other model letters can move with the enlarged curve; no plan changes price tier. Workload profiles, ranking rules and plan price floors stay the same.

[OpenAI's current pricing table](https://developers.openai.com/api/docs/pricing) now explicitly prices long-context cache reads for GPT-5.6 Terra at $0.40 and Luna at $0.04, correcting the former $0.20 and $0.02 bands above 272K input tokens. The older GPT-5.6 and GPT-6 rows also gain their documented 922,000-token input ceiling. [Grok Build 0.1](https://docs.x.ai/developers/models/grok-build-0.1) now records the published 500K context window. [Mistral now publishes Codestral's $0.03 cached-input rate](https://docs.mistral.ai/inference/pricing), replacing the unknown cached rate. Claude Pro's obsolete $20 Agent SDK credit wording is removed: [the SDK changes were paused](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan), and signed-in usage draws from subscription limits.

After the November 22 promotion ended, [OpenCode's current Go model API](https://opencode.ai/inference/go/v1/models) publishes GLM-5.3 monthly caps of $200 on Go and $400 on Go Plus. Those replace $15 and $120; the same shared allowance and 20% five-hour / 50% weekly limits still apply. No model or plan was newly confirmed retired, and existing legacy IDs remain available for saved boards.

Official prices and quota evidence were re-read across the represented providers. Verification dates advance only for checked facts. The stale-record count falls from 79 to 18: GLM Pro/Max dollar prices could not be re-read from the public subscription page; the other remaining old records are historical quotas or terms on legacy SuperGrok, Cursor, Kimi and Max 20x plans. Their previous values and dates are retained, so the strict 30-day freshness check still fails. This pass does not claim those terms were freshly verified.

## Catalog changes, November 19 2026

Added four models, using published standard rates in USD per 1M tokens:

| Model | Input | Cached input | Output |
| --- | --- | --- | --- |
| [GPT-6.2 Astra](https://developers.openai.com/api/docs/models/gpt-6.2-astra) | $8 | $0.40 | $40 |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | $2 | $0.10 | $10 |
| [Gemini 4 Neon](https://aistudio.google.com/docs/pricing#gemini-4-neon) | $3 | $0.15 | $15 |
| [Qwen4-Max](https://www.alibabacloud.com/help/en/model-studio/qwen4-max) | $1.50 | $0.075 | $4.50 |

The GPT-6.2 rows have typed price bands above 272K input tokens: input and cache rates double, while output costs 1.5x. Their 1.05M context window includes a 922K input ceiling and 128K output ceiling. The pricing engine stops quoting requests beyond that input ceiling. Neon uses the same conservative 1M unified context bound as the other Gemini 4 rows; its synchronous output default is 65,536, with longer output through long decode. Qwen4-Max records Singapore International pricing and default thinking-mode limits: 983,616 input and 262,144 output tokens. [Alibaba’s International console](https://modelstudio.console.alibabacloud.com/ap-southeast-1/model/market/detail/qwen4-max) confirms the cached rate.

[ChatGPT Plus and Pro](https://learn.chatgpt.com/docs/pricing) gain GPT-6.2 Astra and Sol in Work and Codex. Plus’s model-specific quota labels now show 6–50 and 17–180 local messages per five hours respectively. All four ChatGPT plans include the coding-client access flag, so Codex workloads can find them; coding-client capacity remains unproven and does not spend the separate API credit. [Google AI Pro and both Ultra tiers](https://gemini.google/us/subscriptions/) gain Neon. [OpenCode’s public pay-as-you-go model API](https://opencode.ai/inference/v1/models) lists both GPT-6.2 models and Neon; they join the Zen roster.

[OpenCode’s Go model API](https://opencode.ai/inference/go/v1/models) lists Qwen4-Max with $15 and $60 monthly caps on Go and Go Plus. Those plans gain the model. The same API currently shows GLM-5.3 at $500 and $1,000, but [the Go docs](https://opencode.ai/docs/console/go/) say the higher limits end November 22. Following the existing temporary-multiplier policy, the standing GLM-5.3 caps remain $15 and $120, and the dated boost is in the notes.

No comparable Intelligence Index v5.0 scores were verified for these additions, so they are listed without tiers. All seven existing model and plan boards and working models stay unchanged. No additional catalog model or plan was confirmed retired; this pass does not rebase the index or alter scenario bars.

## Catalog changes, November 16 2026

Added **[Gemini 4 Hydrogen](https://aistudio.google.com/docs/models/gemini-4-hydrogen)**, generally available since [November 12](https://aistudio.google.com/docs/changelog#11-12-2026). Its [standard paid-tier rates](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) are $1.50 input / $0.075 cached / $7.50 output per 1M tokens. Google also offers an API free tier. Implicit caching is supported; explicit caching is not. The unified input/output window and long-decode output ceiling are 1,048,576 tokens, recorded at the same conservative 1M bound as Argon and Carbon. Default synchronous output is 65,536 tokens.

[Google AI Pro and both Ultra tiers](https://gemini.google/us/subscriptions/) include Hydrogen. Their prices and quota fields stay the same. [OpenCode’s Console model list](https://opencode.ai/docs/console/models) lists it too, so it joins the Zen pay-as-you-go roster. Google AI Plus also includes it, but its $4.99 monthly price remains below this catalog’s $10 floor.

Hydrogen is listed without a tier: its [current Artificial Analysis result](https://artificialanalysis.ai/models/gemini-4-hydrogen) uses Intelligence Index v5.0.1, while this catalog uses v5.0. No existing model or plan changes letter or working model, and no scenario bar changes. No additional catalog model or plan was confirmed retired in this pass.

## Catalog changes, November 12 2026

Added three models after checking their published API rates, token limits, and plan access.

- **[Claude Fable 5.2](https://platform.claude.com/docs/en/models/fable-5-2/overview)**: $8 input / $0.20 cached / $40 output per 1M tokens, with 1M context and 128K maximum output. The headline uses standard global pricing; fast mode is a separate rate. [Max and Ultra include Fable 5.1 and 5.2](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan) up to half their weekly limit, so both models join those rosters. Pro requires extra usage credits for Fable and does not gain included Fable access.
- **[Gemini 4 Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon)**: generally available on the paid API since [November 10](https://aistudio.google.com/docs/changelog#11-10-2026). The headline is the [standard $4 / $0.20 / $20 rate](https://aistudio.google.com/docs/pricing#gemini-4-carbon); the $2 / $0.10 / $10 introduction through November 30 stays in the note. Its unified 1,048,576-token context and long-decode ceiling use the same conservative 1M catalog bound as Argon. Both [Google AI Ultra tiers](https://gemini.google/us/subscriptions/) now include it.
- **[Muse Ember](https://dev.meta.ai/docs/muse-ember)**: $0.10 input / $0.004 cached / $0.50 output up to 200K input tokens; [above that boundary the full request uses $0.30 / $0.012 / $1.50](https://dev.meta.ai/docs/pricing-rate-limits). The model has 1,048,576 context tokens and 524,288 maximum output tokens. It joins all three listed [Muse Code subscriptions](https://dev.meta.ai/docs/muse-code/subscriptions); their prices and relative limits stay the same.

[OpenCode’s Console model list](https://opencode.ai/docs/console/models) also includes all three additions, so they join the OpenCode Zen pay-as-you-go roster.

Carbon carries its [published October 28 Intelligence Index v5 result of 59 at high effort](https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1). It enters **D** on daily use, easy coding, medium coding, and writing, and **C** on hard coding, research, and innovation. No existing model changes letter; no plan changes letter or working model. Fable 5.2 and Ember stay listed without tiers because their current Artificial Analysis results use v5.0.1, while this catalog uses v5.0.

[Anthropic still lists Fable 5.1 as active](https://platform.claude.com/docs/en/about-claude/model-deprecations), so its existing record stays. No additional retirement was confirmed. This pass does not rebase the index or change scenario bars.

## Catalog changes, November 9 2026

- Added **MiniMax M3** at [MiniMax’s standard API rates](https://platform.minimax.io/docs/pricing/overview): $0.30 input / $0.06 cached / $1.20 output per 1M tokens up to 512K input tokens, then $0.60 / $0.12 / $2.40. [OpenCode Go and Go Plus](https://opencode.ai/docs/console/go/) list monthly caps of $60 and $180 for M3, respectively. M3 is unscored here because its live [Artificial Analysis result](https://artificialanalysis.ai/models/minimax-m3) uses v5.0.1 and the catalog still uses v5.0.
- [DeepSeek’s API docs](https://api-docs.deepseek.com/quick_start/pricing/) identify the current V4.1 Flash endpoint as the **1017** snapshot. Its existing ID now carries the snapshot’s [v5.0 Intelligence Index score of 32](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5) at max reasoning, so it enters S on all seven preset boards and becomes the working model for Go and Go Plus across those presets. The two plans keep their previous letters and price ceilings. V4 Pro now records its published 384K output limit. Rates are unchanged; both notes clarify that Chinese public holidays are off-peak.
- [OpenCode lists](https://opencode.ai/docs/console/go/#usage-limits) monthly caps of $100 on Go and $200 on Go Plus for DeepSeek V4.1 Flash. No active catalog entries were confirmed retired in this pass.

## Catalog changes, November 5 2026

Re-read GPT-5.6 Sol from the [model page](https://developers.openai.com/api/docs/models/gpt-5.6-sol) and the [pricing page](https://developers.openai.com/api/docs/pricing) on November 5. The published rate is still $4 input / $0.40 cached / $20 output. Both pages now say the promotional pricing is available until November 30, 2026. The previous note said at least through November 21, 2026. Neither page states a separate post-promotion standard rate, so that published rate stays the headline. The long-context band stays $8 / $0.80 / $30. No score, roster, or scenario bar changed, so no letter or working model moves.

## Catalog changes, November 2 2026

Re-read from Claude's pricing page and the subscriber API credits guide, Mistral's Large 4 card, inference pricing, and models overview, and OpenCode Go's docs on November 2. One new plan. One plan renamed in place. One plan marked legacy. One model repriced. One model marked legacy. No scenario bar moved. Kimi K2.7 Code, the DeepSeek model rows, and the Gemini rows stay as they were. Legacy SuperGrok, Cursor, and Kimi plans stay retired.

### Claude Max and Claude Ultra

[Claude pricing](https://claude.com/pricing) lists the paid personal tiers as Pro, Max, and Ultra. Max is $100 a month, with 5x Pro usage every 5 hours and every week, and Fable up to half the weekly limit. Ultra is $200 a month, with 10x Pro weekly usage and no 5-hour limit for verified accounts, and the same Fable cap. Max includes $100 a month of API credits. Ultra includes $200 a month, which the page describes as up from $100 on Max.

[The credits guide](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers) lists Max at $100 and Ultra at $200, still with a 7-day wait before a new subscriber can claim them. Pro is not eligible. The guide's upgrade path is Max to Ultra. Max 20x is not on either page.

`claude-max-5x` keeps its id. The name is now Claude Max. The quota text matches the current 5x window, including Fable up to half the weekly limit. The $100 credit, the 7-day wait, and the access list stay. It remains over the ceiling on daily use and easy coding, **D** on medium coding and writing, and **C** on hard coding, research, and innovation.

`claude-ultra` is the new $200 plan. It copies Max's roster, access list, and credit fields, with a $200 credit and the same 7-day wait. It takes the board place Max 20x held: over the ceiling on daily use, easy coding, medium coding, and writing, and **D** on hard coding, research, and innovation. No other plan changes letter.

`claude-max-20x` stays in the catalog with `availability: "legacy"` and `replacedBy` set to `claude-ultra`. It leaves Recommend and the new-buyer tier board. The recorded quota is still the former 20x allowance.

The pricing comparison marks Haiku Yes on Max and Ultra, under the same plan limits as Opus and Sonnet. Both current rosters now list Haiku 5.5 with Opus 5, Opus 5.5, and Sonnet 5.5. Haiku 5.5 scores 36, which clears every preset bar, and it is the cheapest model on the roster, so the chat and coding-client working model on both plans is Haiku 5.5 on every preset. Plan letters do not move, because the board ranks plans by monthly price. The direct-API comparison was already priced on Haiku 5.5. Fable stays a half-week relative cap in the quota text. Claude Pro and legacy Max 20x keep their previous rosters.

### Mistral Large 4

[The model card](https://docs.mistral.ai/models/mistral-large-4-0) and [inference pricing](https://docs.mistral.ai/inference/pricing) show $0.70 input / $0.07 cached / $2.10 output per 1M tokens. The card shows no sale wording. The license line is Mistral Ecosystem Open Weight License. The stored rates were $1.36 / $0.14 / $4.18. The score stays 26 on Intelligence Index v5.0, variant high.

The cut moves letters only on lanes Large 4 already cleared:

- Daily use and easy coding, bar 18: Large 4 rises from **A** to **S**. DeepSeek V4 Pro falls from **S** to **A**.
- Writing, bar 26: Large 4 rises from **A** to **S**. Step 5 Preview falls from **S** to **A**.
- Medium coding (bar 29), hard coding, research, and innovation (bar 32): 26 is still short. No letter moves.

No plan was judged on Large 4, so no plan letter or working model moves from the price.

### Mistral Large 3

[The models overview](https://docs.mistral.ai/getting-started/models/) lists Mistral Large 3 (`mistral-large-2512`) in the deprecated and retired table: deprecated 10/31/2026, retirement 4/30/2027, alternative Mistral Large 4. The row stays, with `availability: "legacy"` and `replacedBy` set to `mistral-large-4`. The inference pricing page no longer lists it, so the stored $0.50 / $1.50 rates are the last published ones. It has no v5.0 score, and no plan lists it, so it was already off every board. It now also drops out of Recommend.

### OpenCode Go DeepSeek caps

[OpenCode Go](https://opencode.ai/docs/go/) raises the DeepSeek V4.1 Flash monthly cap from $80 to $100 on Go and from $160 to $200 on Go Plus. Each model's 5-hour limit stays 20% of its monthly cap, and the weekly limit stays 50%. The other caps printed on that page still match the stored figures, including Kimi K2.7 Code at $60 and $180.

DeepSeek V4.1 Flash is not the working model on any preset. Daily use and writing use MiniMax M3.1 Flash. The other five lanes use Claude Haiku 5.5. Go stays **S** on every lane. Go Plus stays over the ceiling on daily use and easy coding, and **B** on the other five.

## Catalog changes, October 29 2026, Intelligence Index v5.0

Rebased the catalog from Artificial Analysis Intelligence Index v4.3.2 onto
**v5.0**, released October 27, 2026.
[The methodology page](https://artificialanalysis.ai/methodology/intelligence-benchmarking)
names it "Artificial Analysis Intelligence Index v5.0" and says it incorporates
9 evaluations: AA-Briefcase v1.1, AutomationBench-AA, GDP.pdf, FrontierCode 2.0,
Terminal-Bench 4.0, AA-Omniscience v1.1, HLE-Diamond, CritPt v2 (Hard Subset),
and Terminal-Bench-Science 0.1.0. `capabilityIndex.version` is `5.0`. The scale
line is "0-100 composite of nine published evaluations". No prices, rosters, or
plan records changed. Gemini 4 Carbon leads the new index at 59 and is outside
this catalog, so this pass does not add it.

### How the bars moved

Scores are not comparable across index versions, so every scenario bar moved
with the scale. Where the anchor still has a v5.0 score, the bar moved by that
anchor's delta and the gap stayed put. GLM-5.3 is the anchor for hard coding,
research, and innovation. It fell from 45 to 32, a delta of −13, and those three
bars moved from 45 to **32**. The gap stays 0.

Daily use, easy coding, medium coding, and writing were anchored on models
Artificial Analysis no longer scores (Gemini 3.1 Pro, Claude Sonnet 5, and
GPT-5.6 Luna). Those bars cannot follow an anchor delta. They moved by the
median delta of the 20 models published on both versions. Sorted deltas are
−15, −13, −13, −13, −12, −12, −12, −11, −10, −9, −9, −9, −7, −4, −3, −2, 0, 0,
3, 4. The median of the 10th and 11th is **−9**. Daily and easy coding moved
from 27 to **18**. Medium coding moved from 38 to **29**. Writing moved from 35
to **26**.

An unscored model cannot stay an anchor. The replacement is the scored model
with the smallest nonnegative headroom over the new bar, with an id tie-break.
Daily and easy coding anchor on DeepSeek V4 Pro (23). Medium coding anchors on
MiniMax M3.1 Flash (29), ahead of Step 5 Preview at the same score. Writing
anchors on Mistral Large 4 (26). Hard coding, research, and innovation stay on
GLM-5.3.

Among the 20 models scored on both versions, daily and easy coding keep the
same qualifiers. Medium coding loses Mistral Large 4, which fell 12 points
while the bar fell 9. Writing loses DeepSeek V4 Pro, which fell 13 points while
the bar fell 9. Hard coding, research, and innovation gain Claude Haiku 5.5,
which fell 7 points while the frontier bar fell 13.

### Scores

Each number is the headline Intelligence Index on the model page the catalog
already cited, read October 29, 2026, at the same effort variant. A page that
shows N/A is recorded as `capability: null` with a note. No score was guessed.

| Model | v4.3.2 | v5.0 | Variant |
| --- | --- | --- | --- |
| GPT-6 Astra | 53 | **57** | max |
| Claude Fable 5.1 | 53 | **49** | max |
| Gemini 3.8 Flash | 41 | **31** | high |
| DeepSeek V4 Pro | 36 | **23** | max |
| GLM-5.3 | 45 | **32** | max |
| Muse Spark 1.3 | 48 | **36** | max |
| Qwen3.8-Max | 45 | **34** | — |
| Grok 4.7 | 46 | **34** | xhigh |
| Step 5 Preview | 44 | **29** | — |
| Claude Opus 5.5 | 58 | 58 | max |
| GPT-6 Luna | 37 | **28** | max |
| GPT-6.1 Sol | 52 | **55** | max |
| Claude Sonnet 5.5 | 56 | **54** | max |
| Claude Haiku 5.5 | 43 | **36** | max |
| Mistral Large 4 | 38 | **26** | reasoning → **high** |
| Gemini 4 Argon | 53 | **50** | high |
| Muse Wonder | 52 | **43** | max |
| MiniMax M3.1 Flash | 42 | **29** | — |
| Kimi K3.1 Pro | 55 | **46** | — |
| GPT-6.1 Terra | 51 | 51 | max |

The Mistral Large 4 page the catalog already cites now titles the model
"Mistral Large 4 (high)" and scores 26, so the variant field is `high`. The
DeepSeek V4 Pro page at the same URL now titles "DeepSeek V4 Pro 0813 (max)"
and scores 23. The catalog name stays DeepSeek V4 Pro. Grok 4.7 stays on the
xhigh page, which scores 34.

### No v5.0 score

These rows stay listed and priced. `capability` is `null`, and the note says
Artificial Analysis does not publish an Intelligence Index v5.0 score, checked
2026-10-29.

- GPT-5.6 Sol, GPT-5.6 Terra, GPT-5.6 Luna
- Claude Opus 5, Claude Sonnet 5, Claude Haiku 4.5
- Gemini 3.1 Pro
- Grok 4.6, Grok 4.5
- Mistral Large 3
- GLM-5.3-Flash
- Kimi K3, Kimi K2.7 Code
- DeepSeek V4.1 Flash
- GPT-6 Sol

DeepSeek V4.1 Flash is N/A at
`https://artificialanalysis.ai/models/deepseek-v4-1-flash`. The separate
snapshot
`https://artificialanalysis.ai/models/deepseek-v4-1-flash-1017` scores 32. That
page is a different row, so 32 is not copied here. Grok Build 0.1 and Codestral
were already unscored. Artificial Analysis has no model page for either, so
v5.0 does not score them.

### Grade changes

Letters are still the cost curve among models that clear the bar. A cell shows
the v4.3.2 letter, then the v5.0 letter when it moved. `below` means the model
has a score and misses the bar. `unscored` means `capability` is null.

| Model | v4.3.2 | v5.0 | Daily | Easy | Medium | Hard | Research | Writing | Innovation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6 Astra | 53 | 57 | D | D | D | D | D | D | D |
| GPT-5.6 Sol | 47 | — | D→unscored | D→unscored | D→unscored | C→unscored | C→unscored | D→unscored | C→unscored |
| GPT-5.6 Terra | 42 | — | C→unscored | C→unscored | C→unscored | below→unscored | below→unscored | C→unscored | below→unscored |
| GPT-5.6 Luna | 37 | — | S→unscored | S→unscored | below→unscored | below→unscored | below→unscored | S→unscored | below→unscored |
| Claude Opus 5 | 51 | — | D→unscored | D→unscored | D→unscored | C→unscored | C→unscored | D→unscored | C→unscored |
| Claude Fable 5.1 | 53 | 49 | D | D | D | D | D | D | D |
| Claude Sonnet 5 | 38 | — | C→unscored | C→unscored | C→unscored | below→unscored | below→unscored | C→unscored | below→unscored |
| Claude Haiku 4.5 | 15 | — | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored |
| Gemini 3.1 Pro | 30 | — | C→unscored | C→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored |
| Gemini 3.8 Flash | 41 | 31 | B→C | B | B | below | below | B→C | below |
| Grok 4.6 | 44 | — | B→unscored | B→unscored | B→unscored | below→unscored | below→unscored | B→unscored | below→unscored |
| Grok 4.5 | 39 | — | B→unscored | B→unscored | B→unscored | below→unscored | below→unscored | B→unscored | below→unscored |
| Grok Build 0.1 | — | — | unscored | unscored | unscored | unscored | unscored | unscored | unscored |
| DeepSeek V4 Pro | 36 | 23 | A→S | A→S | below | below | below | A→below | below |
| Mistral Large 3 | 9 | — | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored |
| Codestral | — | — | unscored | unscored | unscored | unscored | unscored | unscored | unscored |
| GLM-5.3 | 45 | 32 | B | B | A | S→A | S→A | A | S→A |
| GLM-5.3-Flash | 42 | — | S→unscored | S→unscored | S→unscored | below→unscored | below→unscored | S→unscored | below→unscored |
| Kimi K3 | 44 | — | C→unscored | C→unscored | C→unscored | below→unscored | below→unscored | C→unscored | below→unscored |
| Kimi K2.7 Code | 26 | — | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored | below→unscored |
| Muse Spark 1.3 | 48 | 36 | A | A | A | S | S | A | S |
| Qwen3.8-Max | 45 | 34 | B | B | B | A | A | B | A |
| DeepSeek V4.1 Flash | 39 | — | S→unscored | S→unscored | S→unscored | below→unscored | below→unscored | S→unscored | below→unscored |
| Grok 4.7 | 46 | 34 | B | B→C | B | B | A→B | B | A→B |
| Step 5 Preview | 44 | 29 | A→S | A→S | S | below | below | A→S | below |
| Claude Opus 5.5 | 58 | 58 | C→D | C→D | C | B→C | B→C | C→D | B→C |
| GPT-6 Sol | 48 | — | C→unscored | C→unscored | C→unscored | B→unscored | B→unscored | C→unscored | B→unscored |
| GPT-6 Luna | 37 | 28 | S | S | below | below | below | S | below |
| GPT-6.1 Sol | 52 | 55 | C | C | B→C | A→B | B | C | B |
| Claude Sonnet 5.5 | 56 | 54 | C | C | B→C | A→B | B | C | B |
| Claude Haiku 5.5 | 43 | 36 | S | S | S | below→S | below→S | S | below→S |
| Mistral Large 4 | 38 | 26 | A | A | A→below | below | below | A | below |
| Gemini 4 Argon | 53 | 50 | C→D | C→D | C | B→C | B→C | C→D | B→C |
| Muse Wonder | 52 | 43 | C→D | C→D | C | B→C | B→C | C→D | B→C |
| MiniMax M3.1 Flash | 42 | 29 | S | S | S | below | below | S | below |
| Kimi K3.1 Pro | 55 | 46 | C | C | C | B→C | B→C | C | B→C |
| GPT-6.1 Terra | 51 | 51 | A | A | A | S | S | B | S |

### What that does to plans

Plan letters move only where the qualifying population changed.

- Daily use and easy coding: ChatGPT Plus and Claude Pro rise from **C** to **B**. Kimi Plus leaves both boards, because its only roster model, Kimi K3, has no v5.0 score.
- Medium coding and writing: Kimi Plus leaves the boards. It was **S** on both.
- Hard coding, research, and innovation: Kimi Plus was already below the bar. It is now unscored. Kimi Pro, Max, and Ultra stay put, because they include Kimi K3.1 Pro at 46.

Working models move where the previous choice lost its score or a newly eligible cheaper model clears the bar.

- OpenCode Go and Go Plus: daily use and writing use MiniMax M3.1 Flash ($20 and $80 caps). Easy coding, medium coding, hard coding, research, and innovation use Claude Haiku 5.5 ($15 and $60 caps). Go stays **S** on every lane. Go Plus stays over the price ceiling on daily use and easy coding, and **B** on the other five.
- GLM Coding Lite, Pro, and Max: daily use, easy coding, medium coding, and writing move from GLM-5.3-Flash to GLM-5.3. Letters do not move.
- X Subscription Premium, Super, and Ultra: daily use, easy coding, medium coding, and writing move from Grok 4.5 to Grok 4.7. Letters do not move.
- OpenCode Zen: hard coding, research, and innovation move from Muse Spark 1.3 to Claude Haiku 5.5. Zen is unpriced, so it has no letter.
- Legacy Cursor Pro, Pro+, and Ultra: hard coding, research, and innovation move from Grok 4.7 to Claude Haiku 5.5. They stay off the new-buyer board.
- Legacy SuperGrok Lite, Super, Plus, and Heavy, plus Kimi Plus and legacy Kimi Moderato: daily use, easy coding, medium coding, and writing have no scored model left on the roster.

ChatGPT Plus and the three Pro plans stay on GPT-6 Luna for daily use, easy coding, and writing, and on GPT-6.1 Terra for medium coding, hard coding, research, and innovation. Claude Max prices its API credit on Haiku 5.5 for hard coding, because Haiku now clears that bar and is cheaper than Sonnet 5.5. The chat roster stays Sonnet 5.5.

## Catalog changes, October 29 2026

Re-read from OpenAI's model page, pricing page, changelog, and the ChatGPT
pricing and API-credits guides on October 29. One new model row. Three ChatGPT
Pro plans gain a monthly API credit. No model price changes, and no plan price
changes. GPT-5.6 Terra stays. Kimi K2.7 Code stays. Legacy Kimi, Cursor, and
SuperGrok plans stay retired.

### Added: GPT-6.1 Terra

| | GPT-6.1 Terra |
| --- | --- |
| Provider | OpenAI |
| Input / cached / output | $1 / $0.05 / $5 |
| Context | 1.05M, 128K maximum output |
| Index v4.3.2 | 51 (max) |

Released October 26, 2026.
[The model page](https://developers.openai.com/api/docs/models/gpt-6.1-terra)
publishes $1 input / $0.05 cached input / $5 output per million tokens.
Prompts with more than 272K input tokens are priced at 2x input and cache
rates and 1.5x output for the full request. The long-context band is that
multiplier applied to the published rates: $2 input / $0.10 cached / $7.50
output, threshold 272001. 30-minute cache writes are $1.25 and 12-hour cache
writes are $2.50; the catalog has no cache-write field, so those rates stay
in the note.
[Pricing](https://developers.openai.com/api/docs/pricing) and the
[changelog](https://developers.openai.com/api/docs/changelog) name the same
model.
[Artificial Analysis](https://artificialanalysis.ai/models/gpt-6-1-terra)
scores the max variant at 51 on Intelligence Index v4.3.2.

It is the cheapest model that clears the 45 bar, so it takes **S** on hard
coding and research. It is second-cheapest on innovation and also **S** there.
It takes **A** on daily use, easy coding, and medium coding, and **B** on
writing. Adding it recuts the curves:

- Daily use and easy coding: GLM-5.3 falls from **A** to **B**.
- Medium coding: Gemini 3.8 Flash falls from **A** to **B**.
- Hard coding: Qwen3.8-Max falls from **S** to **A**; Grok 4.7 falls from **A** to **B**.
- Research and innovation: Qwen3.8-Max falls from **S** to **A**; GPT-6.1 Sol and Claude Sonnet 5.5 fall from **A** to **B**.

No other model letter moves. Cursor and OpenCode Zen, Go, and Go Plus do not
list it.

### ChatGPT rosters and Pro API credits

[ChatGPT pricing](https://learn.chatgpt.com/docs/pricing) says GPT-6.1 Terra
is available in Work and Codex on Plus, Pro, Business, Enterprise, and Edu,
and not in Chat. Plus, Pro ($100), Pro ($200), and Pro ($500) list it. The
note on each of those plans says it is not in Chat. Business, Enterprise, and
Edu are not plans in this catalog. On medium coding, hard coding, research,
and innovation the four plans are now judged on GPT-6.1 Terra instead of
GPT-6.1 Sol. Daily use, easy coding, and writing stay on GPT-6 Luna, which is
cheaper and still clears those bars. Plus publishes 35–285 GPT-6.1 Terra local
messages per five hours, so those four lanes show that range. No plan changes
tier letter.

The [API credits guide](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)
and the October 28 changelog give Pro a monthly OpenAI API credit equal to
the subscription price: $100, $200, and $500. The credits expire at the end of
the billing cycle and do not roll over. The subscription must be at least 7
days old to claim them. Plus is not eligible, and its note still says API
platform usage is billed separately. The three Pro plans record the credit the
same way Claude Max does: `includedApiValue`, `apiCreditClaimAfterDays: 7`,
and `apiIncluded` of "Scoped credits". Each also lists `api` next to
`chat-app`. The credit is the allowance when the comparison asks for direct API
access, and when it accepts any surface. Both readings price the credit on
the cheapest model from that provider that clears the bar, at the workload's
cache share. On an easy-coding month that both $100 credits cover, ChatGPT
Pro ($100) and Claude Max (5x) tie on price and the lower id selects Pro,
priced on GPT-6 Luna. Hard coding prices Pro's credit on GPT-6.1 Terra,
because Luna misses that bar. Chat, Work, and Codex estimates stay on the
unpublished app quota, so the credit is not counted as coverage of those
apps.

## Catalog changes, October 26 2026

Re-read from Kimi's pricing page and OpenCode Go's docs on October 26. One new
model row. OpenCode Go and Go Plus gain three models those pages now list.
Kimi K2.7 Code stays, with a retirement note. No model price changes, and no
plan price changes.

### Kimi K3.1 Pro

[Chat pricing](https://platform.kimi.ai/docs/pricing/chat) lists `kimi-k3.1-pro`
at $2.00 input / $0.20 cached input / $10.00 output per million tokens, one
rate across a 1,048,576-token window, recorded as 1.048576M. Kimi bills cache
misses, cache writes, and cache hits as separate slices of the same input
tokens. The default 5-minute cache write is $2 per million tokens, the same
as input, and the caching guide says that write was already included in the
input price, so the stored rates cover it. The optional 1-hour write is $4
per million tokens and stays in the note. Released October 23, 2026.
[The quickstart](https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart)
and [the launch post](https://www.kimi.ai/blog/kimi-k3-1-pro) name the same
model. [Artificial Analysis](https://artificialanalysis.ai/models/kimi-k3-1-pro)
scores it 55 on Intelligence Index v4.3.2. Kimi K3 stays listed as the
previous-generation model. The catalog row is `kimi-k3-1-pro` only.

The $2 / $0.20 / $10 rate matches Claude Sonnet 5 and GPT-6 Sol, so the new
row joins that price group. It takes **C** on daily use, easy coding, medium
coding, and writing, and **B** on hard coding, research, and innovation. Every
other model's letter stays put.

### OpenCode Go and Go Plus

[opencode.ai/docs/go](https://opencode.ai/docs/go/) and
[opencode.ai/go](https://opencode.ai/go) add three rows. Existing caps stay as
they were.

| Model | Go monthly cap | Go Plus monthly cap |
| --- | --- | --- |
| Kimi K3.1 Pro | $15 | $60 |
| Gemini 4 Argon | $30 | $120 |
| MiniMax M3.1 Flash | $20 | $80 |

Gemini 4 Argon is the paid catalog model. The Go table shows its token rates
at 50% off through November 30, 2026, matching Google's introductory rate, and
the stored caps are the printed $30 and $120. MiniMax M3.1 Flash is the paid
catalog model at $20 and $80. The earlier free promo row is a different offer
and stays unmapped.

GLM-5.3-Flash still buys the most calls on daily use, easy coding, medium
coding, and writing. GLM-5.3 still does on hard coding, research, and
innovation. Working models stay those two, and every plan letter stays put.

### Kimi K2.7 Code

[Chat pricing](https://platform.kimi.ai/docs/pricing/chat) says K2 series
models are closed to newly registered users from October 31, 2026, and all K2
series models are planned to retire by the end of December 2026. The row
stays, with that note. OpenCode Go, Go Plus, and Zen still list it. The score
is 26, so the row stays off every scenario board. No letter moves.

### Kimi membership rosters

[The launch post](https://www.kimi.ai/blog/kimi-k3-1-pro) says Kimi K3.1 Pro is
available on Kimi.ai, Kimi Work, and Kimi Code.
[The Kimi Code models page](https://www.kimi.com/code/docs/en/kimi-code/models)
gives Plus and Moderato access to `k3.1-pro` and publishes the 1,048,576-token
window for Pro and Allegretto and above. It does not publish Plus's or
Moderato's token count. The catalog has one K3.1 Pro row, and that row is the
1,048,576-token model, so Plus and Moderato do not list it. Pro, Max, Ultra,
Allegretto, Allegro, and Vivace do. Moderato, Allegretto, Allegro, and Vivace
stay legacy and stay off the new-buyer board.

K3 scores 44 and misses the 45 bar. K3.1 Pro scores 55. On hard coding,
research, and innovation, Pro takes **A**, Max **B**, and Ultra **D**. Plus
stays off those three boards. Removing Plus's $19 price from that curve moves
Google AI Pro and Meta One Premium from **A** to **S**, and Kimi Max from
**C** to **B**. Daily use, easy coding, medium coding, and writing already
included these plans on K3, and those letters stay put. The quota remains a
relative limit, so the new letters have unproven capacity.

## Catalog changes, October 22 2026

Re-read from the providers' own pages on October 22. Four current Kimi plans
replace four legacy names at the same monthly prices. OpenCode Zen gains two
models already in the catalog. Mistral Large 4's launch sale is gone from the
model card. OpenCode Go's Step 5 Preview caps are the standard ones. No model
row is removed, and no model price changes.

### Kimi Plus, Pro, Max, and Ultra

[Membership plans overview](https://www.kimi.ai/help/membership/membership-overview)
lists the current international plans. Annual totals stay in the notes.

| Plan | Monthly | Annual total | Agent credits | Parallel Agent tasks |
| --- | --- | --- | --- | --- |
| Kimi Plus | $19 | $180 | Baseline | 2 |
| Kimi Pro | $39 | $372 | 2× | 2 |
| Kimi Max | $99 | $948 | 5× | 4 |
| Kimi Ultra | $199 | $1,908 | 10× | 4 |

Pro and above include Goal Mode and a dedicated Kimi Claw. Every new plan
includes Kimi Code with a rolling 5-hour limit and no weekly limit. Each roster
is `kimi-k3`. Evidence, confidence, and cache ratios follow the legacy row at
the same monthly price.

[Pricing details](https://www.kimi.ai/help/membership/membership-pricing) says
Moderato, Allegretto, Allegro, and Vivace are legacy plans.
[Credit update and usage rules](https://www.kimi.ai/help/membership/update-rules)
says those plans keep the weekly Kimi Code limit. They stay in the catalog
with `availability: "legacy"`, the same prices and rosters, and `replacedBy`
pointing at Plus, Pro, Max, and Ultra.

The new plans cost the same as the names they replace, and they offer the same
model, so every current price group is unchanged. No plan and no model changes
letter. Plus holds the letter Moderato held: **A** on daily use and easy
coding, **S** on medium coding and writing. Pro holds **B** and Max holds **D**
on medium coding and writing. Kimi K3 scores 44, so none of the four is ranked
on hard coding, research, or innovation. Pro, Max, and Ultra are over the $30
cap on daily use and easy coding. Ultra is over the $100 cap on medium coding
and writing.

### OpenCode Zen roster

[opencode.ai/docs/zen](https://opencode.ai/docs/zen/) lists Claude Sonnet 5.5 and
Muse Wonder 1.0. `opencode-zen` gains `claude-sonnet-5-5` and
`meta-muse-wonder-1-0`. No model row changes. Zen has no monthly price, and
cheaper models already on the roster still win every lane, so its working
model does not change.

### Mistral Large 4 sale ended

[The model card](https://docs.mistral.ai/models/mistral-large-4-0) shows only
$1.36 input / $0.14 cached / $4.18 output. The stored rates were already those
figures. The note no longer describes a live launch sale. No model letter moves.

### OpenCode Go Step 5 caps

[opencode.ai/docs/go](https://opencode.ai/docs/go/) shows Step 5 Preview at the
standard $15 on Go and $60 on Go Plus. The notes no longer describe a
limited-time 4× cap of $60 / $240. Allowances stay $15 and $60. Working models
and plan letters do not move.

### Claude Haiku 4.5

The [models overview](https://platform.claude.com/docs/en/about-claude/models/overview)
lists Claude Haiku 4.5 among Legacy models that remain available. The
[deprecations table](https://platform.claude.com/docs/en/about-claude/model-deprecations)
lists `claude-haiku-4-5-20251001` as Active, with retirement not sooner than
October 15, 2026. The row stays.

## Catalog changes, October 19 2026

Re-read from the providers' own pages on October 19. Two new models, three Muse
Code plans, three M Plan tiers, a cache-hit correction on Step 5 Preview, and
two OpenCode Go roster edits. Mistral Medium 3.5, Mistral Small 4, Qwen3.8-Flash, Qwen3.7-Plus, MiniMax
M3, and Gemini 3.1 Flash-Lite stay out. So do free and stealth promos, separate
Ultrafast / Fast / Priority rows, Contributor variants, and Muse Wonder Full.
Muse Code Everyday Usage is $5/month and stays under the $10 floor.

### Added: Muse Wonder

| | Muse Wonder |
| --- | --- |
| Provider | Meta |
| Input / cached / output | $4 / $0.20 / $20 |
| Context | 1.048576M (1,048,576 tokens) |
| Index v4.3.2 | 52 (max) |

Announced October 12, 2026. API id `muse-wonder-1.0`. Standard mode only on
Model API; Contributor mode is not available for Muse Wonder there. The pricing
page publishes one rate for the whole window. The models page states a
1,048,576-token context window, recorded as `1.048576M` so eligibility uses
that count. Muse Wonder Full is available only with a Muse Code subscription
and has no public API price, so it is not a row. Artificial Analysis publishes 52 for
the max variant on index v4.3.2.

It prices identically to Claude Opus 5.5 and Gemini 4 Argon, so it joins their
letter: **C** on daily use, easy coding, medium coding, and writing, and **B**
on hard coding, research, and innovation. The same price does not add a price
group, so no other model changes letter because of it.

Cursor's model page confirms Muse Wonder is a third-party model. On legacy Pro,
Pro Plus, and Ultra it draws from the Other Models pool at API list price, so
those three plans keep `meta-muse-wonder-1-0`. The X Subscription models page
says third-party models are not in the included weekly pool; Premium and above
bill them from prepaid credit, so Premium, Super, and Ultra stay on Grok.
OpenCode Go lists Muse Spark Contributor, not this standard model. Meta One
plan pages describe consumer AI usage and do not name Muse Wonder, so Meta One
Premium stays on the inferred Muse Spark 1.3 roster. The separate Muse agent
Power ($20) and Maximum ($100) plans publish a weekly token allowance and do
not name Muse Wonder or Muse Spark, so they are not added.

At a tie, `claude-opus-5-5` sorts ahead of `meta-muse-wonder-1-0`, and cheaper
models already win the lanes Muse Wonder clears. It is not the working model on
any Cursor plan, and those cards do not change.

### Added: Muse Code High, Power, and Maximum

Meta's Muse Code help page and product page publish four subscriptions.
Everyday Usage is $5/month and stays out. The other three are new rows:
provider Meta, official relative limits, and a CLI-only key.

| Plan | Monthly | Included usage |
| --- | --- | --- |
| Muse Code High Usage | $15 | Everything in Everyday Usage, at 5×. Everyday is 10-50 prompts every 5 hours |
| Muse Code Power Usage | $50 | Everything in High Usage, plus Muse Wonder Full, at 20× Everyday Usage |
| Muse Code Maximum Usage | $200 | Everything in Power Usage, at 80× Everyday Usage |

Each roster is Muse Spark 1.3 and Muse Wonder. Spark 1.2 is on every Muse Code
plan and is not a catalog row. Muse Wonder Full has no public API price.
Contributor mode is the default and can be turned off; the pages do not publish
a separate Standard-mode prompt count. The 10-50 range stays as published and
is not multiplied into a stored call count. Sources:
[What is a Muse Code subscription?](https://dev.meta.ai/help/subscriptions/what-is-a-muse-code-subscription),
[Muse Code](https://dev.meta.ai/products/muse-code),
[Subscriptions](https://dev.meta.ai/docs/muse-code/subscriptions), and
[Models](https://dev.meta.ai/docs/models).

Muse Spark 1.3 scores 48 and is cheaper than Muse Wonder, and it clears every
bar, so the working model on all three plans is Muse Spark 1.3 on every lane.

One new price group under each cap moves plan letters:

- Daily use and easy coding (cap $30; Power and Maximum are over the cap): High
  Usage enters at **S**. GLM Coding Lite falls from **S** to **A**. Kimi
  Moderato falls from **A** to **B**.
- Medium coding and writing (cap $100; Maximum is over the cap): High Usage
  enters at **S**. Kimi Moderato falls from **S** to **A**. Power Usage enters
  at **C**.
- Hard coding, research, and innovation (cap $200): High Usage enters at **S**.
  Google AI Pro and Meta One Premium fall from **S** to **A**. Power Usage
  enters at **B**. Google AI Ultra (5x) falls from **B** to **C**. Maximum
  Usage joins the existing $200 group at **D**.

Kimi Moderato is absent from the 45-bar boards because Kimi K3 scores 44.

### Added: MiniMax M3.1 Flash

| | MiniMax M3.1 Flash |
| --- | --- |
| Provider | MiniMax |
| Input / cached / output | $0.15 / $0.015 / $0.60 |
| Context | 1M (1,000,000 tokens) |
| Index v4.3.2 | 42 |

GA October 19, 2026. API id `MiniMax-M3.1-Flash`. Early anonymous serving was
Space Bunny. Thinking depth is tunable through effort, and the model takes
text, image, and video input. The pricing overview publishes one rate.
Artificial Analysis publishes 42 on index v4.3.2 and does not label an effort
variant, so the record has no `variant`.

It clears every bar under 45 and misses the frontier bar. It enters at **S**
on daily use, easy coding, medium coding, and writing.

MiniMax is a new provider, and `rendered-html` requires an orb colour per
provider, so `app/globals.css` gained one. The colour is a chosen swatch picked
for distinctness, not a brand asset.

OpenCode Go lists "MiniMax M3.1 Flash Free", a limited-time free row. That row
is not this paid model, and Go and Go Plus do not list it.

One new price group moves the quintile cuts on the lanes it enters:

- Daily use, easy coding, and writing: Step 5 Preview falls from **S** to **A**.
  Claude Sonnet 5.5 and GPT-6.1 Sol fall from **B** to **C**.
- Medium coding: no existing model changes letter. Step 5 Preview stays **S**.
- Hard coding, research, and innovation: MiniMax misses the 45 bar, so those
  lanes do not move.

### Added: M Plan Go, Explore, and Build

The current new-buyer subscription is M Plan, not the retired Token Plan names.
[M Plan overview](https://platform.minimax.io/docs/m-plan/intro) lists Go,
Explore, and Build, and every tier includes MiniMax-M3.1-Flash for text.
[The monthly offer page](https://platform.minimax.io/docs/m-plan/monthly-offer)
publishes the regular prices. A 50% first-month discount dated through October
14 stays out of the stored price. Annual billing (10 months for 12) is noted
and is not the monthly headline.

| Plan | Monthly | Included text usage |
| --- | --- | --- |
| M Plan Go | $22 | Baseline; 5-hour and weekly windows |
| M Plan Explore | $55 | 3× Go |
| M Plan Build | $132 | 7.5× Go |

No page publishes a numeric token allowance, so the quotas stay relative.
Explore and Build also include the H3 video model, which is not a catalog text
row. The Subscription Key covers MiniMax Code and other tools; a pay-as-you-go
API key is a separate bill. Token Plan Plus, Max, and Ultra are closed to new
purchases. The [subscriber notice](https://platform.minimax.io/docs/m-plan/token-plan-notice)
maps them onto M Plan and does not publish their dollar prices, so they are
not rows.

M3.1 Flash scores 42. It clears every bar under 45 and misses the frontier
bar, so Go and Explore are ranked on the lanes it clears and Build is over
the $100 cap on those lanes. Hard coding, research, and innovation do not
rank any M Plan tier.

- Daily use and easy coding: Go enters at **C**. Kimi Moderato rises from **B** to **A**.
- Medium coding and writing: Go enters at **A**. Explore enters at **C**. Kimi Moderato rises from **A** to **S**. Kimi Allegro falls from **C** to **D**.

### Cache hit correction: Step 5 Preview

Cache hits go from $0.05 to $0.10 per million tokens. Input stays $1 and output
stays $2.70, re-read from the StepFun pricing page on October 19. The previous
$0.05 figure is not on that page.

The correction is small. On daily use the per-call cost moves from about
$0.003105 to $0.003120, and Step 5 stays between DeepSeek V4.1 Flash and
DeepSeek V4 Pro on every lane it clears. The S-to-A drops above come from the
new MiniMax price group.

### OpenCode Go roster

[opencode.ai/docs/go](https://opencode.ai/docs/go/) now lists paid Step 5 Preview and no
longer lists Grok 4.6. Go and Go Plus gain `step-5-preview` and drop
`grok-4-6` from `modelIds` and `modelAllowances`. The Grok 4.6 API row stays.
Cursor, the X Subscription, SuperGrok, and OpenCode Zen still list it.

The Go table prints Step 5 Preview's monthly cap as ~~$15~~ **$60** on Go and
~~$60~~ **$240** on Go Plus, marked "4× · Limited time", and does not print an
end date. The stored caps are the standard ones, $15 and $60. A temporary
multiplier is not the headline number, so the current 4× figures stay in the
plan notes.

Step 5 scores 44 and misses the 45 bar. On every lane it clears, GLM-5.3-Flash's
cap still buys more calls than Step 5's standard cap. Grok 4.6 was not the
working model on either plan. OpenCode Go and Go Plus keep the same working
models and the same letters: Flash on the light lanes, GLM-5.3 on hard coding
and research.

## Catalog changes, October 15 2026

Re-read from the providers' own pages on October 15. One new model, three new
plans, and a formal legacy status on the Cursor and SuperGrok tiers they
replace for new buyers. Plus at $8/mo stays out under the $10 subscription
floor.

### Retired for new buyers: SuperGrok and legacy Cursor plans

The X Subscription replaced SuperGrok and the personal Cursor plans for new
customers. Those records stay in the catalog with `availability: "legacy"` and
a `replacedBy` pointer so existing subscribers still see prices and quotas, but
they are excluded from the new-buyer tier board and from Recommend.

| Legacy plan | Monthly | Comparable X Subscription |
| --- | --- | --- |
| SuperGrok Lite | $10 | Premium ($30) |
| SuperGrok | $30 | Premium ($30) |
| SuperGrok Plus | $100 | Super ($100) |
| SuperGrok Heavy | $300 | Ultra ($200) |
| Cursor Pro | $20 | Premium ($30) |
| Cursor Pro Plus | $60 | Super ($100) |
| Cursor Ultra | $200 | Ultra ($200) |

No Cursor Teams plans were in the catalog. Mapping and closed-to-new-customers
status re-read from [Cursor pricing help](https://cursor.com/help/account-and-billing/pricing),
[xAI X Subscription announcement](https://x.ai/news/x-subscription), and
[xAI X Subscription pricing](https://docs.x.ai/x-subscription/pricing)
(verified 2026-10-15).

### Added: Gemini 4 Argon

| | Gemini 4 Argon |
| --- | --- |
| Provider | Google |
| Input / cached / output | $4 / $0.20 / $20 |
| Context | 1M (1,048,576 tokens); max output 1M (sync default 65,536; long decode up to context) |
| Index v4.3.2 | 53 (high) |

GA October 13, 2026. Standard rate from December 1, 2026 shown; an introductory
rate of $2 / $0.10 / $10 runs through November 30, 2026. Implicit caching only;
one published rate across the full window; Batch and Flex are 50% of standard.
Artificial Analysis publishes 53 for the high variant on index v4.3.2, matching
the catalog.

It enters the model boards at **C** on daily use, easy coding, medium coding,
and writing, and at **B** on hard coding, research, and innovation. Cursor Pro,
Pro Plus, and Ultra list it in the Other Models pool. OpenCode Zen's price table
lists it. Google AI Pro and both Ultra tiers include it. OpenCode Go's
"Gemini 4 Argon Contributor" rate is the invite-only contributor tier, not the
standard model, so Go and Go Plus do not list it (same precedent as Muse Spark
Contributor).

### Added: The X Subscription (Premium, Super, Ultra)

Cursor and SpaceXSI launched The X Subscription on October 12, 2026. New
customers start here; existing Cursor Pro / Pro+ / Ultra and SuperGrok
subscribers can keep those plans. Catalog entries:

| Plan | Monthly | Annual | Included usage |
| --- | --- | --- | --- |
| X Subscription Premium | $30 | $300 | 4× Plus weekly Cursor-models pool |
| X Subscription Super | $100 | $1,000 | 15× Plus weekly pool + priority at peak |
| X Subscription Ultra | $200 | $2,000 | 50× Plus weekly pool + earliest access |

One weekly pool covers Grok 4.7, Grok 4.6, Grok 4.5, and Composer 2.5 across
Cursor, Grok apps, and Grok Bot. Third-party models are not included; on
Premium and above they bill at API list price from prepaid credit. Grok API
access is billed separately and does not draw from the pool. Composer 2.5 is
named in the plan notes but is not a separate API catalog row (Cursor-only
overage rates). Plus at $8/mo is under the floor and is omitted.

The weekly pool is a relative limit, so capacity stays **unproven** on every
board. Premium enters at **D** on daily use and easy coding (under the $30
ceiling), **A** on medium coding, writing, hard coding, research, and
innovation. Super is over the $30 daily/easy ceilings and enters at **D** on
medium coding and writing, **C** on the three 45-bar lanes. Ultra is over the
$100 medium/writing ceilings and enters at **D** on hard coding, research, and
innovation. Working model is Grok 4.5 on the lower bars and Grok 4.7 once the
bar reaches 45.

Cursor Pro, Pro Plus, and Ultra, and the four SuperGrok tiers, stay in the
catalog as `availability: "legacy"` for existing subscribers (see the
retirement table above). Their rosters and prices are unchanged aside from
Gemini 4 Argon on the three Cursor plans.

### OpenCode Go docs citation

`docs/go` is back (HTTP 200). OpenCode Go and Go Plus now cite
https://opencode.ai/docs/go/ again. Flash caps of $80 / $160 are unchanged.

## Catalog changes, October 12 2026

OpenCode Go and Go Plus raised the published monthly dollar cap for DeepSeek
V4.1 Flash. Re-read from [opencode.ai/go](https://opencode.ai/go) on October 12
(`docs/go` returned 404 that day).

| Plan | `deepseek-v4-1-flash` |
| --- | --- |
| OpenCode Go | $60 → **$80** |
| OpenCode Go Plus | $120 → **$160** |

Notes on both plans now list Flash on its own line instead of the old $60 /
$120 cohort with GLM-5.3-Flash and Kimi K2.7 Code (Go) or with GLM-5.3 (Go
Plus). No other model allowances, roster entries, or Ultrafast / promo tiers
were touched. Working models and plan letters do not move: GLM-5.3-Flash still
buys the most calls on the light lanes, and GLM-5.3 still wins hard coding and
research.

## Catalog changes, October 8 2026

Re-read from the providers' own pages on October 8. Two new models, a cache-read
cut on Claude Sonnet 5.5, and monthly Claude API credits on both Max plans.
Gemini 4 Argon stays out: it is not generally available. Step 5 Preview's
limited-time free OpenCode Go access stays out.

### Added: Claude Haiku 5.5

| | Claude Haiku 5.5 |
| --- | --- |
| Provider | Anthropic |
| Input / cached / output | $0.10 / $0.01 / $0.50 up to 100,000 tokens; $0.50 / $0.05 / $2.50 over that |
| Context | 1M, 128K maximum output (300K on Batch, beta) |
| Index v4.3.2 | 43 (max) |

Released October 7, 2026. The second band starts at 100,001 tokens, so a prompt
of exactly 100,000 stays on the base rate. 5-minute cache writes are $0.125
and $0.625; 1-hour writes are $0.20 and $1. Batch is 50% off. Retirement is not
sooner than October 7, 2027. Artificial Analysis publishes 43 for the max
variant.

The short-context rates match GPT-6 Luna. No scenario sends more than 90K input
tokens, so the upper band prices nothing on the board. Haiku ties Luna and
enters at **S** on daily use, easy coding, and writing. Luna scores 37 and
misses the 38 bar, so on medium coding Haiku is a new cheapest model and enters
at **S**. It scores 43 and misses the 45 bar, so hard coding, research, and
innovation do not list it.

Cursor's models page prices it in the Other Models pool, so Pro, Pro Plus, and
Ultra list it. OpenCode Go lists it at a $15 monthly cap and Go Plus at $60.
OpenCode Zen's price table matches both bands, so Zen lists it too. Claude Pro
and both Max plans do not: Haiku 4.5 is not on those rosters, and this pass
stays consistent. claude.com/pricing does mark Haiku as included on Pro and
both Max tiers. That roster is unchanged here.

Working models move; plan letters do not. Claude Pro's working model becomes
Sonnet 5.5 on daily use, easy coding, medium coding, and writing, because the
cache cut below makes 5.5 cheaper than Sonnet 5 whenever any input is cached.
It was already Sonnet 5.5 on the 45-bar lanes. The three Cursor plans and
OpenCode Zen switch to Haiku on every lane it clears.

Go and Go Plus publish a different monthly cap per model, so they are judged
on the eligible model whose cap buys the most calls. Each model's 5-hour
window is 20% of that cap and its weekly window is 50%. On Go, GLM-5.3-Flash,
Kimi K2.7 Code, and DeepSeek V4.1 Flash are $60; the other roster models,
including Haiku, are $15. Daily use, easy coding, medium coding, and writing
select Flash at $60 ($12 per 5 hours, $30 per week). Medium coding is about
12,200 calls on Flash and about 3,900 on Haiku. Hard coding and research still
select GLM-5.3 at $15. Go Plus selects Flash at $180 on those four lanes and
GLM-5.3 at $120 on hard coding and research. Plan letters do not move.

### Cache read cut: Claude Sonnet 5.5

Cache reads go from $0.20 to $0.10 per million tokens. The Claude Platform
release notes for October 7, 2026 state the cut, and the pricing page agrees.
5-minute writes stay $2.50, 1-hour writes stay $4, and input and output stay
$2 / $10. Cursor's models page already shows the $0.10 cache read. OpenCode
Zen's price table still shows $0.20; the catalog follows Anthropic.

The new rate ties Sonnet 5.5 with GPT-6.1 Sol on every scenario. It rises from
**C** to **B** on daily use, easy coding, and writing, and from **B** to **A**
on hard coding, research, and innovation. It stays **B** on medium coding.

### Added: Mistral Large 4

| | Mistral Large 4 |
| --- | --- |
| Provider | Mistral |
| Input / cached / output | $1.36 / $0.14 / $4.18 |
| Context | 1M |
| Index v4.3.2 | 38 (reasoning) |

Public Preview since October 6, 2026. The docs navigation publishes the card
at `docs.mistral.ai/models/mistral-large-4-0`. Open-weight Mixture-of-Experts; the
changelog says open weights are coming soon. The headline is the standard rate.
A 2-week 50% launch sale ($0.68 / $0.07 / $2.09) is on the model card and is
not the headline. The changelog says the sale lasts two weeks from October 6
and does not print a calendar date, so October 20, 2026 in the note is derived
as fourteen days after that release. Artificial Analysis scores the reasoning
version at 38 and does not label a max effort. That page also calls the model
Preview and lists a context window near 524K; the catalog uses Mistral's 1M.

It clears every bar under 45 and misses the frontier bar. It enters at **A**
on daily use, easy coding, medium coding, and writing. The new price group
moves unchanged models:

- Daily use and writing: Qwen3.8-Max falls from **A** to **B**.
- Easy coding: Gemini 3.8 Flash falls from **A** to **B**.
- Medium coding: Muse Spark 1.3 falls from **S** to **A**; Qwen3.8-Max and
  Grok 4.5 fall from **A** to **B**; Claude Sonnet 5 and GPT-6 Sol fall from
  **B** to **C**; GPT-5.6 Sol falls from **C** to **D**.

No plan changes letter. OpenCode Zen lists Mistral Large 4 because its standard
prices match the headline; the Zen row also prints the launch sale.

### Claude Max API credits

Max 5x now includes $100 of Claude API credits a billing cycle, and Max 20x
includes $200. They cover the Claude API, Managed Agents, the Agent SDK, and
playground. They do not cover Claude Code or extra usage in the apps. They
arrive each cycle and expire with no rollover. Pro is not eligible. A new
subscriber can claim them only after 7 days on the plan, by linking a Claude
Console organization.

The figures are `includedApiValue` ($100 and $200) and `apiIncluded` reads
"Scoped credits". Both plans list `api` alongside chat and the coding client.
The credit is the allowance only when the comparison accepts direct API
access: "API" or "any surface". Under "any surface" a Max plan is read both
ways, on its app quota and on its credit, and the stronger reading is kept, so
accepting more surfaces never makes it look worse than API-only. The API
reading prices the credit on the cheapest Anthropic model in the catalog that
clears the bar, at the workload's own cache share. Daily use is
Haiku 5.5. Hard coding still uses Sonnet 5.5, because Haiku misses that bar.
Rankings, chat, and coding-client comparisons still use the Max app roster and
the relative app limit, so the credit is not counted as coverage of Claude or
Claude Code.

The seven-day wait is `apiCreditClaimAfterDays: 7`. The comparison is of a
typical month, and every cycle's credit arrives once the first is claimed, so
the credit still counts as a monthly allowance. The estimate's label names the
wait (*Included API credit, claimable after 7 days on the plan*), so a reader
buying Max for the credit sees that the first week is not covered.

## Catalog changes, October 5 2026

Re-read from the providers' own pages on October 5. One new model, one new
plan, long-context bands for the OpenAI models and for Grok Build 0.1, and two
corrections. Gemini 4 Argon is not in this pass: it is not generally available.

### Added: Claude Sonnet 5.5

| | Claude Sonnet 5.5 |
| --- | --- |
| Provider | Anthropic |
| Input / cached / output | $2 / $0.20 / $10 |
| Context | 1M, 128K maximum output |
| Index v4.3.2 | 56 (max) |

Released September 28, 2026, at Sonnet 5's token rates. Cache reads are $0.20;
5-minute cache writes are $2.50 and 1-hour writes are $4. Batch is 50% off, and
US-only inference is 1.1x. Retirement is not sooner than September 28, 2027.

It enters the model boards at **C** on daily use, easy coding, and writing, and
at **B** on medium coding, hard coding, research, and innovation. No other
model changes letter. The three Cursor plans list it, because Cursor's models
page prices Sonnet 5.5 in the Other Models pool that Pro, Pro Plus, and Ultra
include. Claude Pro and both Max plans list it too: claude.com/pricing marks
Sonnet as included on Pro and Max, and the same page's current lineup is
Sonnet 5.5.

On the lower bars Sonnet 5 and Sonnet 5.5 cost the same, and an equal price
breaks toward the earlier id, so Claude Pro's working model stays Sonnet 5 on
daily use, easy coding, medium coding, and writing. Sonnet 5 scores 38 and
misses the 45 bar, so on hard coding, research, and innovation Pro now qualifies
and lands at **A** via Sonnet 5.5. Max's working model becomes Sonnet 5.5 on
every lane, because it is cheaper than Opus 5.5 and clears every bar. Max's
letters do not move.

### Added: OpenCode Go Plus

$40 a month, above the $10 floor. Same models and token prices as OpenCode Go,
with higher per-model monthly caps. The docs page does not print a launch date
(it says last updated October 3, 2026); Go Plus was added to those docs on
September 28, 2026. Each model's 5-hour limit is 20% of its monthly cap and its
weekly limit is 50%. Capacity follows the selected working model's published
monthly cap: GLM-5.3-Flash and Kimi K2.7 Code are $180, GLM-5.3 and DeepSeek
V4.1 Flash are $120, and Kimi K3, Qwen3.8-Max, DeepSeek V4 Pro, Grok 4.7, Grok
4.6, GPT-6 Luna, and GPT-5.6 Luna are $60. The $180 recorded on the quota is
GLM-5.3-Flash's cap. Hard coding and research select GLM-5.3 ($120, so $24 / 5
hours and $60 / week). Writing selects GPT-6 Luna ($60, so $12 / 5 hours and
$30 / week). Kimi K3 is $60 here, against $15 on Go.

$40 is over the $30 daily-use and easy-coding ceilings, so Go Plus is listed off
those boards. It enters at **B** on medium coding, writing, hard coding,
research, and innovation. Adding it recuts those curves: SuperGrok rises from B
to A on medium coding and writing, and Cursor Pro Plus falls from B to C on the
same two. On the three 45-bar lanes, GLM Coding Pro falls from B to C and GLM
Coding Max from C to D.

### Corrected: OpenCode Go includes Grok 4.7

The Go docs list Grok 4.7, with a $15 monthly cap. It was missing from
`opencode-go`. It does not become the working model on any lane: a cheaper
model on the plan still clears each bar. OpenCode Go's letter does not move.

### OpenAI long-context rates above 272K

The pricing page prices prompts over 272K input tokens from a long-context
column, and the model pages state the same rule for the whole request. The
GPT-6 Astra note used to say the published rates apply across the full window.
That was the opposite of the page, and it is gone.

Standard long-context rates, read from the pricing table (input / cached /
output):

| Model | Long context |
| --- | --- |
| GPT-6 Astra | $20 / $2 / $75 |
| GPT-6.1 Sol | $4 / $0.20 / $15 |
| GPT-6 Luna | $0.20 / $0.02 / $0.75 |
| GPT-5.6 Sol | $8 / $0.80 / $30 |

GPT-6 Sol, GPT-5.6 Terra, and GPT-5.6 Luna are not in that long-context table.
Their model pages state a multiplier only. The bands are derived from it, and
the notes say so: GPT-6 Sol is 2x input and cache and 1.5x output, so $4 /
$0.40 / $15. Terra and Luna say 2x input and 1.5x output and do not mention
cache, so the band is $4 / $0.20 / $18 for Terra and $0.40 / $0.02 / $1.80 for
Luna — input and output derived, cached left at the published short-context
rate.

No scenario sends more than 90K input tokens, so none of these bands changes a
board.

### GPT-5.6 Sol stays on its published rate

OpenAI calls the $4 / $0.40 / $20 price promotional pricing available until
November 30, 2026. The pricing page does not state a separate
post-promotion standard rate, so the headline stays the only rate the page
prints. The old note that called this a "standard rate reduced" was wrong about
that, and now says it is promotional.

### Corrected: Claude Haiku 4.5 context

The model comparison lists 200K context and 64K maximum output. The catalog had
1M and no output ceiling. Prices are unchanged at $1 / $0.10 / $5. Haiku 4.5 is
still Active; retirement is not sooner than October 15, 2026. Its score of 15
is below every bar, and 200K still holds every profile, so nothing moves.

### Grok Build 0.1 long-context band

The xAI pricing table prices prompts at or above 200K at $2 input / $0.40
cached / $4 output. Base rates are unchanged at $1 / $0.20 / $2. Build 0.1 is
unscored, and no profile reaches 200K, so the board does not move.

## Catalog changes, October 2 2026

A freshness pass, driven by the new report at the end of `models:validate`
rather than by memory. Ten plan records had not been re-read since August 21
while every model price was within fifteen days — a gap the page had no way to
show, because it advertised the newer of the two file dates. Six were
re-verified; four could not be.

### Corrected: the OpenCode Zen model roster

Zen listed one model, Kimi K3. Its own page offers 26 of the catalog's 29. A
plan is judged on the cheapest model it offers that clears the bar, so a
one-model roster understated it badly — and because Kimi K3 does not clear the
45 bar, Zen was being dropped from three boards entirely:

| Scenario | Working model before | After |
| --- | --- | --- |
| Daily use, easy coding, writing | Kimi K3 | GPT-6 Luna |
| Medium coding | Kimi K3 | GLM-5.3-Flash |
| Hard coding, research, innovation | *gated out* | Muse Spark 1.3 |

Nothing about Zen's terms changed: still pay-as-you-go, still no monthly fee.
`modelIds` is the field that rots quietly, because a plan can gain model access
without any price change to prompt a re-read.

### Corrected: Claude Pro's published quota

The record claimed "5x Free plan allowances". Anthropic's pricing page says only
"more usage" for Pro and reserves the 5x and 20x language for Max, so that
multiple was not supported by the page the record cited. The $20 monthly figure
is real but comes from the Agent SDK article, which the `quotaDetail` now cites,
and it covers Agent SDK usage in your own projects — not interactive Claude
Code, web chat or Cowork. The note says so. Price unchanged at $20.

Saying that in the note was not enough. The record also carried
`quotaDetail.kind: "dollar-allowance"`, and the engine converts a monthly dollar
allowance straight into a covered call count — so a credit scoped to the Agent
SDK was being counted as proof that Pro covered the chat and coding-client
workloads it is actually ranked on. Pro's own `access` list never claimed `api`,
so the allowance applied to a surface the plan does not even offer. It is now a
`relative-limit` with `evidence: "Official relative limit"`, matching Max 5x and
20x, which publish the same credit and were already modelled that way. The
dollar figures came off all three; with a `quotaDetail` present, the legacy
`includedApiValue` field was never read, and leaving it invited the misreading
back in.

**This empties the chat-app board of winners.** Every consumer chat plan in the
catalog — ChatGPT Plus, Claude Pro, Google AI Pro, SuperGrok, Meta One Premium,
Kimi — publishes a relative limit, and none converts to a monthly call count.
Pro was the only one that appeared provable, and only because of this bug. A
chat-app workload now lists all nineteen plans with their prices and reports no
proven winner, which is the honest answer: no provider publishes enough to earn
one. The regression test that asserted a chat-app winner always exists was
encoding the bug, and now asserts what actually has to hold — that no winner is
ever drawn from the wrong access surface.

### Added: quota dates are counted separately from plan dates

`verifiedAt` on a plan and on its `quotaDetail` age independently, and the
freshness report was only counting the first. Claude Max 5x and 20x were reading
as fresh on a September 28 plan date while the quota each is judged on had not
been re-read since August 21. The report now counts `plan-quota` as its own
record kind, which took the catalog from 83 dated records to 110 and surfaced
four stale entries that three of them had been hiding. They are reported, not
back-dated: nobody has opened those pages, and pretending otherwise is the thing
the report exists to prevent.

### Corrected: the Kimi membership source URL

`www.kimi.com` now serves a yuan-denominated lineup including an Andante tier
the catalog never carried. The USD figures the four records hold are on
`www.kimi.ai`, where all four were re-read unchanged: Moderato $19, Allegretto
$39, Allegro $99, Vivace $199, with their agent-credit and database-call
allowances as recorded. Only the source URL moved, which matters because a
source that no longer states the number is not a source.

### Re-sourced: three of the four SuperGrok tiers

Every xAI page refuses automated requests, so these were read by a human from
two screenshots. That turned out to matter, because the two pages disagree:
`x.ai/pricing` lists Free, SuperGrok and SuperGrok Plus, while
`grok.com/supergrok` carries all the paid tiers and prices each as "USD/month".
All three records now cite the latter, since it is the page that states them.

| Tier | Price | Change |
| --- | --- | --- |
| SuperGrok | $30 | confirmed; quota now "5x longer conversations in Chat; best model in Expert mode with higher limits" |
| SuperGrok Plus | $100 | confirmed; quota reworded to the page's own usage language |
| SuperGrok Heavy | $300 | confirmed; `confidence` raised from Low to Medium |

Heavy had been `confidence: Low` because, in its own words, "the $300 price is
corroborated from checkout and community sources". xAI now prints it, so the
record stops apologising for itself and joins its siblings at Medium — their
quotas are all relative limits that convert to no call count, which is what the
Medium reflects.

The old quota wording for SuperGrok and Plus — "shared weekly product usage pool
with pay-as-you-go overage" — is on neither page and has been replaced by what
is.

### Still not verified: SuperGrok Lite

Neither page prints a price for it, so its `verifiedAt` stays at August 21 and
`models:validate --max-age=30` keeps failing. It has not been retired: the
SuperGrok card lists "Everything in Lite", so the tier exists. A date bumped
without a reading would be the one failure this pass exists to prevent.

## Catalog changes, September 30 2026

### Added: GPT-6.1 Sol

| | GPT-6.1 Sol |
| --- | --- |
| Provider | OpenAI |
| Input / cached / output | $2 / $0.10 / $10 |
| Context | 1.05M, 128K maximum output |
| Index v4.3.2 | 52 (max) |

GPT-6.1 Sol is OpenAI's newer Sol model. It has GPT-6 Sol's input and output
rates, half its cached rate, and scores four points higher. OpenAI's own GPT-6
Sol page points to it as the newer model but does not deprecate GPT-6 Sol, so
both stay in the catalog.

It joins the ChatGPT Plus and Pro rosters, and becomes the working model for all
three ChatGPT plans wherever GPT-6 Sol was: medium coding, hard coding, research
and innovation. No plan changes tier letter. Plus's quota on those lanes now
reads 15–160 GPT-6.1 Sol local messages per five hours, the range OpenAI
publishes. Cursor and OpenCode Go do not list it.

On the model boards it enters at **A** on hard coding, research and innovation,
and at **B** on the other four lanes. Adding a model recuts every curve, so
several neighbours moved up a letter: Qwen3.8-Max rises to S on the three 45
lanes and to A on daily use and writing; Step 5 Preview returns to S on daily
use, easy coding and writing; Gemini 3.8 Flash rises to A on easy coding and
Grok 4.5 to A on medium coding. GPT-5.6 Terra falls from B to C on medium coding.

### ChatGPT Plus and Pro, re-read from OpenAI's page

OpenAI's pricing page changed between September 28 and September 30, and the
ChatGPT records now follow the new page.

- **Pro is sold by price, not by multiplier.** The tiers are $100, $200 and
  $500 a month, and the page no longer says how much more usage each gives than
  Plus. The two existing records are renamed **ChatGPT Pro ($100)** and **($200)**,
  and **ChatGPT Pro ($500)** is new. It adds GPT-6 Astra Ultrafast, which draws
  included usage at 8x the Standard rate. The first two keep their old ids
  (`chatgpt-pro-5x`, `chatgpt-pro-20x`) so that saved personal tier lists don't
  turn their cards into retired ones. The ids are join keys, not labels.
- **Pro's quota is honest about being unknown.** The page says Pro plans
  "currently have no five-hour limit" and that weekly limits may apply, but
  publishes no weekly figure. All three Pro records now carry
  `quotaDetail.kind: "unknown"` with Low confidence, and their cards read
  *unproven*. The Pro message ranges that `lib/format.ts` showed are removed,
  because they described limits that no longer exist.
- **The rosters are the four GPT-6 models.** The page lists GPT-6 Astra,
  GPT-6.1 Sol, GPT-6 Sol and GPT-6 Luna for Plus and Pro. GPT-5.6 Sol, Terra and
  Luna appear only in the legacy credit table, so they leave the ChatGPT rosters.
  They stay in the catalog, because Cursor still offers all three.
- **Plus keeps its published ranges.** They now cover exactly the four GPT-6
  models.

No tier letter moved. Every GPT-5.6 model had already been displaced as a
working model by a cheaper GPT-6 one. Pro ($500) costs more than every board's
price cap, so it is listed in the price book and off every board, the same
treatment SuperGrok Heavy gets.

## Catalog changes, September 28 2026

Three model additions: Anthropic's Claude Opus 5.5, and OpenAI's GPT-6 Sol and
GPT-6 Luna, which fill in the GPT-6 line under Astra. All three are published
under Intelligence Index **v4.3.2**, so no rebase was needed, and no scenario bar
moved because no anchor's score moved.

### Added: Claude Opus 5.5, GPT-6 Sol and GPT-6 Luna

| | Claude Opus 5.5 | GPT-6 Sol | GPT-6 Luna |
| --- | --- | --- | --- |
| Provider | Anthropic | OpenAI | OpenAI |
| Input / cached / output | $4 / $0.20 / $20 | $2 / $0.20 / $10 | $0.10 / $0.01 / $0.50 |
| Context | 1M, 128K maximum output | 1.05M, 128K maximum output | 1.05M, 128K maximum output |
| Index v4.3.2 | **58** (max) | 48 (max) | 37 (max) |

Each is cheaper than the model it sits beside. Opus 5.5 undercuts Opus 5 ($5 /
$25) and scores seven points higher, which makes it the highest-scoring model in
the catalog. Its cache reads are billed at 0.05x input rather than Anthropic's
usual 0.1x. Fast mode ($8 / $40) goes in the note and not in the headline rates,
because a surcharge tier never sets the number on the board. GPT-6 Sol costs half
what GPT-5.6 Sol does and scores one point higher. GPT-6 Luna matches GPT-5.6
Luna's 37 at half the input price and less than half the output price.

### Rosters

- **ChatGPT Plus, Pro (5x) and Pro (20x)** gain GPT-6 Sol and GPT-6 Luna. The
  plan's usage table now lists per-tier message ranges for both.
- **Claude Max (5x) and (20x)** gain Opus 5.5 next to Opus 5. Claude Pro stays
  Sonnet-only: the pricing table says Opus is on every paid plan but doesn't
  name a version, and adding Opus to Pro would be a separate call that puts Pro
  on the frontier boards for the first time.
- **Cursor Pro, Pro Plus and Ultra** gain Opus 5.5, which appears on Cursor's
  model list. Cursor doesn't list GPT-6 yet (it still lists GPT-5.6), so those
  models were not added.
- **OpenCode Go** gains GPT-6 Luna, which its model list now includes. GPT-6 Sol
  is not on that list.

ChatGPT plans don't publish one quota. They publish a range of local messages
per five hours for each model. The quota shown for a ChatGPT plan used to be
chosen by scenario, so medium coding showed a GPT-5.6 Terra range next to "via
GPT-6 Sol". It is now chosen by the plan's working model, with the published
ranges for all six GPT-5.6 and GPT-6 models, so the quota always describes the
model the card names.

### What it did to the board

On the model boards, GPT-6 Luna takes **S on daily use, easy coding and paper
writing**, the three lanes whose bars it clears. That pushes Step 5 Preview from
S to A on all three, Qwen3.8-Max from A to B on daily use and writing, and
Gemini 3.8 Flash from A to B on easy coding. GPT-6 Sol enters at **B** on medium
coding and on the three lanes with a bar of 45 (hard coding, research and
innovation). On those three lanes Opus 5.5 also enters at B, GPT-5.6 Sol falls
from B to C, and Claude Fable 5.1 falls from C to D. Opus 5.5's 58 gives it the most
headroom, but tiers are decided by cost rank among qualifying models, so it does
not reach the top. On medium coding GPT-5.6 Terra rises from C to B, because the
curve is recut over a larger population.

No plan changed tier letter. Several changed their working model:

- ChatGPT Plus and Pro are now judged via **GPT-6 Sol** on medium and hard
  coding, research and innovation, replacing GPT-5.6 Terra or Sol. On daily use,
  easy coding and writing they are judged via **GPT-6 Luna**, replacing GPT-5.6
  Luna.
- Claude Max (5x) and (20x) are now judged via **Opus 5.5** wherever they were
  judged via Opus 5.
- OpenCode Go is now judged via **GPT-6 Luna** on daily use, easy coding and
  writing, replacing GLM-5.3-Flash. It stays at S.
- Cursor's plans don't move. Grok 4.7 is still the cheapest model on the roster
  that clears each bar.

## Catalog changes, September 22 2026

Two model additions that required a catalog-wide index rebase first, and Meta's
new consumer subscription.

### Rebased onto Intelligence Index v4.3.2

Artificial Analysis moved to **v4.3.2**, a point revision of v4.3: the same ten
evaluations and the same four category weights, with AA-Briefcase upgraded to
v1.1 and GDPval-AA to v2.1. Grok 4.7 and Step 5 Preview are both published under
it, and `models:validate` refuses a catalog that mixes index versions, so adding
either model meant re-reading all 22 scored records first. That is the rebase
procedure working as intended rather than an incidental cost: a point revision is
still a revision, and the alternative is a catalog where two scores are not
comparable with the other twenty-two.

Most scores held. Five moved, and one variant label changed:

| Model | v4.3 → v4.3.2 |
| --- | --- |
| Qwen3.8-Max | 40 → **45** |
| Claude Haiku 4.5 | 18 → 15 |
| GPT-5.6 Luna | 38 → 37 |
| DeepSeek V4.1 Flash | 40 → 39 |
| Mistral Large 3 | 10 → 9 |
| Grok 4.3 | 25, but the page now reports the **high** variant where the record cited **medium** |

Bars were re-derived from their anchors, preserving each gap. Six of the seven
did not move because their anchors did not. **Paper writing fell from 36 to 35**,
because its anchor GPT-5.6 Luna lost a point and the bar sits two below it.

Two of those readings deserve a second look before they are trusted too far.
Qwen3.8-Max gaining five points is far outside the drift of a point revision, and
Artificial Analysis now names the model `Qwen3.8 Max (0902)` — this may be a newer
snapshot rather than a re-scoring, which would make the comparison a different
model rather than a moved score. Grok 4.3's variant change has the same shape:
the score is identical at 25, but a score read at a different effort setting is
not the same measurement, and the record now says `high` because that is what the
page reports.

### Added: Grok 4.7 and Step 5 Preview

| | Grok 4.7 | Step 5 Preview |
| --- | --- | --- |
| Provider | xAI | StepFun |
| Input / cached / output | $2 / $0.50 / $6 | $1 / $0.05 / $2.70 |
| Above 200K | $4 / $1 / $12 | — |
| Context | 500K | 1M, 64K maximum output |
| Index v4.3.2 | 46 (xhigh) | 44 |

Grok 4.7 ships at Grok 4.6's prices with a higher score, and carries the same
200K rate band the rest of the Grok line uses. Its fast variant, which doubles
both speed and price and is reachable only through Cursor and Grok Build, is
recorded in the note rather than the headline rates, following the convention
that a surcharge tier never sets the number on the board. Step 5 Preview is the
cheapest model on the catalog that clears the paper writing, daily, easy and
medium coding bars, which is what puts it at S on four lanes.

StepFun is a new provider, and `rendered-html` enforces that every provider in
the catalog has an orb colour of its own, so `app/globals.css` gained one. The
colour is a chosen swatch picked for distinctness from the twelve already in use,
not a brand asset.

### Added: Meta One Premium

Meta launched Meta One on September 16. The individual bundles are Core at $7.99
and **Premium at $19.99**; single-product tiers run $2.99 to $3.99 and creator and
business tiers run $14.99 to $499, none of which are listed here because Meta
describes the added AI usage only for Core and Premium.

Premium is recorded as `Official relative limit` with `quotaDetail.kind:
"relative-limit"`, because Meta publishes no numeric allowance at all — the help
centre says only that "usage allowance increases as you upgrade plans" and that
unused usage does not roll over. That makes the card read *unproven*, which is
the correct outcome rather than a gap.

**The roster on this plan is inferred, and it is load-bearing.** Meta never states
which model a Meta One tier serves. The record points at Muse Spark 1.3 on the
strength of Meta naming Muse Spark as the model powering its Muse agent, and the
plan's note says so. That inference sets the plan's capability to 48, which clears
every bar in the catalog, so Premium ranks A on the four hardest lanes and B on
the rest. It is marked `confidence: Low`. If Meta publishes a per-plan model
matrix, or states that Meta One's AI benefit is confined to image and video
generation, this record should be the first thing revisited — the AI benefit Meta
actually documents for these tiers is media generation, not the text work the
boards price.

Meta One Core, at $7.99, was added in this pass and then removed by the price
floor described below. On the inferred roster it had ranked S on all seven
boards, which is exactly the outcome the floor exists to prevent.

### Removed: subscriptions under $10, and Grok 4.3

Three plans came off the board: **ChatGPT Go** ($8), **Google AI Plus** ($9.99)
and **Meta One Core** ($7.99). All three metered AI access by a relative limit
rather than a quota that converts to a call count, so each ranked near the top of
a price-ordered board while delivering usage far below what that position
implies. The price floor is recorded under "How tiers are decided" above, along
with what it costs: Google AI Plus was the best-evidenced of the three at
`confidence: High`, and a price threshold removes it alongside the weak ones.

**Grok 4.3** was retired as superseded. At 25 on v4.3.2 it cleared no scenario
bar in the catalog, so it was listed and priced but appeared on no board, and no
plan referenced it — its removal moves nothing.

### What moved

Every board moved, which is unusual and worth reading as separate causes.

New model entries:

- **Step 5 Preview** enters at S on daily use, easy coding, medium coding and
  paper writing. It does not clear the 45 bar the other three lanes share.
- **Grok 4.7** enters at A on hard coding, research and innovation, and at B on
  the other four.

Re-scorings, from the rebase:

- **Qwen3.8-Max** enters hard coding, research and innovation at A on its new 45.
- **GPT-5.6 Luna** drops off medium coding entirely: at 37 it no longer clears
  that lane's 38.
- **Claude Sonnet 5** falls B to C on daily use, easy coding and paper writing,
  and **DeepSeek V4 Pro** S to A on the same three.
- **GPT-5.6 Sol** falls A to B and **Claude Opus 5** B to C on the three 45-bar
  lanes, without either changing price or score.

On the plan side, removing the entry tier promoted what sat behind it. SuperGrok
Lite, OpenCode Go and GLM Coding Lite each rise A to S on daily use and easy
coding; GLM Coding Lite and Kimi Moderato rise to S on medium coding and paper
writing; ChatGPT Plus, Claude Pro and Cursor Pro each rise B to A on those two
lanes. Cursor Pro+ falls A to B on the four hardest lanes, and Meta One Premium
enters at A on those and B elsewhere.

None of that is a judgement that an option got better or worse. A letter is a
rank within the qualifying population, so new entrants, one re-scored model and
three departures are each enough to move a lane without anything about the
option that moved having changed.

### Review fixes

Two findings from the automated review on the pull request, both real.

**Cursor's rosters were stale, and it mattered.** They were verified on September
3, before Grok 4.7 existed, so the catalog asserted in Grok 4.7's own note that
Cursor serves the model while no Cursor plan listed it. Cursor's model and pricing
page lists Grok 4.7 on Pro, Pro+ and Ultra at $2 / $0.50 / $6, so all three
rosters gained it. Because `planWorkingModel` picks the cheapest model on a plan
that clears the bar, the three Cursor plans were being costed on hard coding,
research and innovation through GPT-5.6 Sol at $4 / $20 when they in fact offer
Grok 4.7 at $2 / $6 with a score that clears the same bar. Coverage roughly
doubles:

| Plan | Hard-coding calls covered |
| --- | --- |
| Cursor Pro | 57 → 123 |
| Cursor Pro+ | 200 → 432 |
| Cursor Ultra | 1,197 → **2,576** |

Against a 1,500-call profile that moves **Cursor Ultra from under volume to proven
coverage**, so hard coding has a plan that can demonstrate it covers the month
again — the state the September 9 entry recorded as lost. No plan changed tier,
because plans are ranked on price rather than on their working model.

**A separate Grok 4.7 Fast record was not added**, though the review asked for
one. Three reasons: the project's standing convention puts variant pricing in the
`note` rather than in a second record, which is how Muse Spark 1.3's contributor
tier and Qwen3.8-Max's regional endpoints are already handled; the Fast variant is
not sold through the API at all, only through Cursor and Grok Build, and this
catalog lists API models; and since Fast costs exactly twice the standard variant,
`planWorkingModel` — which selects the cheapest qualifying model — could never
choose it, so its absence cannot move any plan number in either direction.

**A published output ceiling is now enforced rather than described.** `gateModel`
checked only that the context window held `input + output`, so a model with a 1M
window and a 64K output cap was priced normally for a request asking 100K of
output — a call it must refuse. The workload form allows up to 500K output, so
this was reachable. `maxOutputTokens` is now a validated field on the model
record, must fit inside the model's own context window, and produces a rejection
state of its own that the board, the comparison table and the no-match
explanations all report.

This was a pre-existing, catalog-wide gap rather than anything Step 5 Preview
introduced: four records carried a published output ceiling in prose only, and all
four are now structural — GPT-6 Astra at 128K, Gemini 3.8 Flash and Step 5 Preview
at 64K, DeepSeek V4.1 Flash at 384K. No preset board moves, because the largest
profile asks for 6,000 output tokens. It changes the Recommend view, where a
custom workload beyond a model's ceiling now shows that model as ineligible
instead of quoting a price for a response it cannot produce.

Not done: the SuperGrok rosters were not re-checked for Grok 4.7 because the
pricing page would not render, so those plans may carry the same staleness the
Cursor ones did.

## Catalog changes, September 17 2026

A price re-verification pass across all 24 models, plus a check of the capability
index. **No rebase was needed:** Artificial Analysis is still on Intelligence
Index v4.3, the version the catalog already carries, and its published
leaderboard still has Claude Fable 5.1 and GPT-6 Astra tied at 53 with Claude
Opus 5 at 51. Eighteen models matched their recorded rates exactly, five records
changed, and one model was retired in favour of its replacement.

**Gemini 3.1 Pro and Grok 4.5 are priceable above 200K for the first time.**
Both carried `unsupportedBeyond` — the flag that makes `callCost` return NaN
rather than silently bill a large prompt at a rate nobody published — because
neither provider listed rates past 200K. Both now do:

| Model | Rates past the threshold | Threshold |
| --- | --- | --- |
| Gemini 3.1 Pro | $4 input / $0.40 cached / $18 output | above 200K; rates up to 200K are inclusive |
| Grok 4.5 | $4 input / $0.60 cached / $12 output | at or above 200K |

Each is now a `rateBands` entry and the `unsupportedBeyond` ceiling is gone,
which is the shape Grok 4.6 and Grok 4.3 already had. No board moved: the largest
scenario profile is hard coding at 90K input, well under either threshold. The
change is visible in Recommend, where a reader entering 250K input now gets $0.85
and $0.84 per call instead of an unpriceable model.

**DeepSeek V4 Pro's cached rate was wrong, and its replacement is an estimate.**
The catalog carried $0.014; DeepSeek publishes $0.044 at peak and $0.022
off-peak. The record now carries **$0.0266**, which is neither — it is a
time-weighted blend of the two, by the 35 peak and 133 off-peak hours in a week.
This is a deliberate exception to the rule that every number in the catalog is a
published one, and the `note` says so in as many words, because a reader running
a round-the-clock workload is billed at neither published rate. Input and output
stay at the published peak. The effect is small, from +0.08% on paper writing to
+1.56% on hard coding, and no model changed tier in any scenario.

**Both DeepSeek notes had the billing windows backwards.** They described
01:00–04:00 and 06:00–10:00 UTC as the *discount* window. DeepSeek's page says
the opposite: those hours are peak, and every other hour bills at half. The
headline numbers were right — peak is correctly recorded as the standard rate —
but the explanation under them told a reader to run their jobs at exactly the
wrong time.

Seven tests moved with this change. `unsupportedBeyond` had only ever been
exercised through gemini-3-1-pro and grok-4-5, so publishing their rates left the
engine's NaN path with no fixture and failed the suite. Those tests now build a
synthetic capped model; the behaviour under test is unchanged, and an ordinary
catalog refresh can no longer break them the same way.

**GLM-5.3-Flash's note described an expired promotion.** It advertised a 50%
promotional rate running through September 9, 2026, eight days before this pass.
The headline rate was always the standard one and is unchanged; the note now
records that the promotion has ended, and that cached input storage is free for a
limited time, which is what Z.ai's page says today.

**Codestral's cached rate was unsourced and is now `null`.** The catalog carried
$0.03; Mistral publishes only $0.30 input and $0.90 output for it, and that $0.03
appears on no Mistral page. `cached: null` is how Mistral Large 3 already records
the same omission from the same page, and it is the honest reading — but it is
not a free correction, because a null cached rate bills cache reads at the full
input price. Codestral's modelled monthly cost rises accordingly, by 7% on paper
writing and 129% on hard coding, where three quarters of input is assumed cached.
Nothing it is ranked against moved: Codestral is `capability: null`, so it is
listed and priced but sits in no tiering population.

**DeepSeek V4 Flash was replaced by DeepSeek V4.1 Flash.** DeepSeek's pricing
page now lists the model as `deepseek-flash` and documents that the legacy
`deepseek-v4-flash` identifier still routes to V4.1 Flash at Flash pricing, so
this is a replacement and not a rename: the new record was added and the old one
retired.

| | V4 Flash (retired) | V4.1 Flash |
| --- | --- | --- |
| Input / cached / output | $0.44 / $0.007 / $1.32 | $0.30 / $0.0036 / $1.20 |
| Intelligence Index v4.3 | 35 | 40 |
| Context | 1M | 1M, 384K maximum output |

Its cached rate follows the same convention as DeepSeek V4 Pro above: input and
output are the published peak rates, and the cached rate is a time-weighted blend
of the $0.006 peak and $0.003 off-peak cache-hit rates. OpenCode Go was the one
plan referencing the retired id and now points at the new one.

**This is the only change in this pass that moved a board**, because the five
extra index points clear two bars the old record missed:

- **Medium coding** (bar 38) admits 16 models rather than 15. V4.1 Flash enters
  at S as the cheapest qualifying option, and no other letter moved.
- **Paper writing** (bar 36) admits 17 rather than 16. V4.1 Flash enters at S,
  and the curve pushes Muse Spark 1.3 from S to A and Grok 4.5 from A to B.
- **Daily use and easy coding** keep their shape: the retired record held S on
  both lanes and its replacement takes it.
- **Hard coding, research and innovation** are unchanged. 40 is still short of the
  45 those three share.

That Muse Spark 1.3 and Grok 4.5 moved without their own price or score changing
is the curve working as intended, and the tradeoff recorded under "How tiers are
decided": a letter is a rank within the qualifying population, so adding a
cheaper option can demote an option that did not change.

Every record now carries a `verifiedAt` of 2026-09-17, and the provenance date in
the introduction moved with them.

Kimi K2.7 Code was re-verified at $0.95 / $0.19 / $4.00 despite its recorded
source URL now redirecting to another host, because the redirect resolves to the
same page; the recorded link was left alone.

## Catalog changes, September 9 2026

Artificial Analysis published **Intelligence Index v4.3** on September 7 2026,
two days after v4.2. It upgrades Terminal-Bench to v4.0 — a harder 66-task set
replacing v2.1 — and swaps AutomationBench-AA in for τ³-Banking. Category
weights are unchanged, and the index still aggregates ten evaluations.

Scores are not comparable across index versions, so all 22 scored models were
re-read together at the same effort variant each record already cited. Every
score fell again, by 1 to 8 points. Each scenario bar was re-derived from its
anchor, preserving the gap between the anchor's score and its own bar:

| Scenario | Anchor | Anchor 4.2 → 4.3 | Bar 4.2 → 4.3 |
| --- | --- | --- | --- |
| Daily use | Gemini 3.1 Pro | 37 → 30 | 34 → 27 |
| Easy coding | Gemini 3.1 Pro | 37 → 30 | 34 → 27 |
| Medium coding | Claude Sonnet 5 | 45 → 38 | 45 → 38 |
| Hard coding | GLM-5.3 | 49 → 45 | 49 → 45 |
| Research | GLM-5.3 | 49 → 45 | 49 → 45 |
| Paper writing | GPT-5.6 Luna | 43 → 38 | 41 → 36 |
| Innovation | GLM-5.3 | 49 → 45 | 49 → 45 |

The tier curve is unchanged: the board still runs S to D with no gaps, for
models in every scenario.

One visible consequence is on the plan side of hard coding. Twelve
subscriptions offer a model that clears the 45 bar — ChatGPT Plus and Pro
through GPT-5.6 Sol, Claude Max through Opus 5, Cursor through Sol and Fable
5.1, GLM Coding and OpenCode Go through GLM-5.3 — and all twelve are ranked on
the board. **None of them can any longer prove it covers the volume**, so every
card on that lane carries a capacity caveat:

- ChatGPT and Claude publish relative limits ("rolling 5-hour", "5x Pro
  allowance") that convert to no call count at all — `unproven`.
- The Cursor pools convert, but to 57, 200 and 1,197 calls against a
  1,500-call month at 90K input — `under volume`.
- GLM Coding and OpenCode Go cap on a weekly or 5-hour window, so a monthly
  total cannot follow — `capped`.

Cursor Ultra is the one that changed. Under v4.2 its working model was Grok 4.6,
whose $400 pool covered 2,576 calls — the only plan on that lane with proven
coverage. Grok 4.6 fell from 51 to 44, below the bar, so the working model
became the pricier GPT-5.6 Sol and the same pool now buys 1,197 calls. One score
moved the whole lane from "one plan proves it" to "none does".

**Roster correction:** GPT-6 Astra was added to the model catalog on September 6
but to no plan, so the ChatGPT subscriptions understated what they reach. Astra
is included for Plus, Pro, Business and Enterprise; it is now listed on ChatGPT
Plus, Pro (5x) and Pro (20x). On Plus it is reachable through Work and Codex
rather than the standard chat picker, which the plan note records. This does not
change any board: `planWorkingModel` picks the cheapest model on a plan that
clears the bar, and GPT-5.6 Sol is cheaper than Astra everywhere both qualify.

Claude Fable 5.1 and GPT-6 Astra now tie at 53 for the top score. Ties resolve
by cost and then by id, so the recommendation stays deterministic.

## Catalog changes, September 6 2026

Artificial Analysis published **Intelligence Index v4.2** on September 4 2026. It
adds AA-Briefcase and Surge's GDP.pdf, upgrades AA-LCR to v1.1, removes the
saturated GPQA Diamond, and raises private held-out evaluations to 40% of the
composite. Scores are not comparable across index versions, so all 21 scored
models were re-read together and `capabilityIndex.version` moved to `4.2`.

Every score fell, by 2 to 12 points. Each scenario bar was therefore re-derived
from its anchor, preserving the gap between the anchor's score and its own bar —
which is what the anchor field exists for:

| Scenario | Anchor | Anchor 4.1.1 → 4.2 | Bar 4.1.1 → 4.2 |
| --- | --- | --- | --- |
| Daily use | Gemini 3.1 Pro | 48 → 37 | 45 → 34 |
| Easy coding | Gemini 3.1 Pro | 48 → 37 | 45 → 34 |
| Medium coding | Claude Sonnet 5 | 55 → 45 | 55 → 45 |
| Hard coding | GLM-5.3 | 60 → 49 | 60 → 49 |
| Research | GLM-5.3 | 60 → 49 | 60 → 49 |
| Paper writing | GPT-5.6 Luna | 52 → 43 | 50 → 41 |
| Innovation | GLM-5.3 | 60 → 49 | 60 → 49 |

Effect on the board: **no scenario's cheapest qualified option changed.** Kimi
K2.7 Code newly clears the daily and easy-coding bars; nothing else moved tier.
Re-deriving from the anchors rather than keeping the old numbers is what kept
the board stable — holding the bars at their v4.1.1 values would have emptied
the frontier scenarios.

**Added: GPT-6 Astra** (OpenAI, released September 3 2026) at $10 input / $1
cached / $50 output per 1M, 1.05M context, 128K max output, Intelligence Index
55 at max effort. Several third-party write-ups report a surcharge above 272,000
input tokens (whole request billed at 2× input and 1.5× output). That claim is
not in OpenAI's published model documentation, so the catalog records the flat
published rates and no rate band. If the surcharge is confirmed from an official
page, add it as `rateBands` — very large prompts are under-priced until then.

Not added: K2 Horizon 375B A23B, which Artificial Analysis listed the same week.
Its token rates were not confirmed from a provider source.

## Catalog changes, September 3 2026

Added, with prices and capability scores read from the sources recorded in each
record:

| Model | Why |
| --- | --- |
| Claude Fable 5.1 | New flagship; supersedes Claude Fable 5 |
| Grok 4.3 | Current, cheaper than 4.5/4.6 with a 1M context window |
| GLM-5.3-Flash | New low-cost sibling of GLM-5.3 |
| Gemini 3.8 Flash | Google's current Flash model; carries the lane on its own |
| Muse Spark 1.3 | Meta's flagship on the Meta Model API; new provider |
| Qwen3.8-Max | Alibaba's flagship on Model Studio; new provider |

Removed as obsolete:

| Model | Why |
| --- | --- |
| o3 | OpenAI lists the `o3-2025-04-16` snapshot for shutdown on December 11 2026, replacement `gpt-5.6-sol` |
| Claude Fable 5 | Superseded by Fable 5.1 at the same base and output price, with 4x cheaper cache reads |
| GLM-5.2 | Same price as GLM-5.3 with a lower index score and a 200K rather than 1M context window |
| Gemini 3.6 Flash | Superseded by Gemini 3.8 Flash at the same standard rate |
| Gemini 3.5 Flash-Lite | Superseded by Gemini 3.8 Flash; the `daily` threshold was re-anchored to Grok 4.3 |

Repriced: GPT-5.6 Sol fell from $5 / $0.50 / $30 to $4 / $0.40 / $20 per 1M
tokens. Four plans that referenced GLM-5.2 were repointed to GLM-5.3.

Credit and quota conversions were re-derived from the provider docs, which
changed two plan families substantially:

- **OpenCode Go** is not a credit system at all. The plan grants dollar-denominated
  usage — $12 per 5 hours, $30 per week, $60 per month — metered at the same
  per-token rates the catalog already stores. It is now modelled as a $60 monthly
  allowance. The previous record carried a borrowed credit formula that overstated
  its capacity by roughly twenty times.
- **GLM Coding plans** do use credits, with the published formula
  `(input x 6.9 + cached x 1.7 + output x 24) / 10,000` for GLM-5.3. The catalog
  previously carried multipliers of `(1, 0.2, 3)`, overstating capacity by about
  eight times. The multipliers are published per model, so a plan's numbers are
  only valid for the model it references.

A regression test now rejects any plan implying more than 25x its subscription
price in metered usage, which is the shape both of those errors took.

Two records carry a price that depends on where or how you call the model, and
say so in their `note` rather than in the headline number:

- **Qwen3.8-Max** is recorded at the International (Singapore) rate of
  $2 / $0.25 / $6. The Beijing, US, Germany, Japan, and Hong Kong endpoints bill
  $1.65 / $0.206 / $4.951.
- **Muse Spark 1.3** is recorded at the standard tier. The contributor tier costs
  $0.10 / $0.002 / $0.20 in exchange for Meta training on prompts and outputs.

Gemini 3.8 Flash follows the existing Flash convention: the standard rate is the
headline and the introductory rate through December 31 2026 sits in the note, so
a temporary discount never moves a model up the board.

## Routes and code layout

The site is three routes, each owning its own state. Visiting one never reads or
writes another's saved data.

| Route | Question it answers |
| --- | --- |
| `/` | **Rankings** — what costs least for a preset kind of work, and how everything is tiered against it |
| `/recommend/` | **Recommend** — what to use for a specific workload, budget, and access requirement |
| `/tier-list/` | **My tier list** — how *you* would rank the models or plans, kept separate from the calculated rankings |

Links from the previous single-page build (`/?view=explore`, `?view=recommendation`,
`?view=rank`) still work: the root recognises them and hands the whole query to
the route that owns it.

| Directory | Holds |
| --- | --- |
| `lib/catalog/` | Catalog types, validation, and the assembled catalog |
| `lib/domain/` | The decision engine: eligibility, pricing, placement, recommendation, the derived decision, and the workload/link contracts |
| `lib/boards/` | The personal-board payload codec and editor operations |
| `lib/browser/` | Versioned storage, URL, and theme adapters — the only modules that touch `window` |
| `components/` | The shared shell, modal, item details, and comparison dialog |
| `features/` | One directory per route: its view, its own state, and its own controls |
| `app/` | Route composition and metadata only |

`lib/` is pure: no React, no DOM, no filesystem. That is what lets the
maintenance CLI (`scripts/update-models.mjs`) and the site share one definition
of eligibility, and lets the engine be tested without rendering anything.

## Personal tier lists

The board on `/tier-list/` is opinion, not calculation, and it is treated as the
reader's own work:

- The payload is versioned and records ordered tiers **and** ordered cards inside
  each tier. Boards saved by the previous build are read and migrated once, in a
  deterministic order, and the original keys are left in place.
- Opening a shared link shows a **preview**. Nothing saved is replaced until
  "Use this board" is pressed, and the board it replaces stays recoverable for
  one step.
- Cards the catalog no longer contains stay visible as retired cards until they
  are explicitly removed, rather than disappearing.
- Every move is available without dragging, as WCAG 2.2 requires: each card has a
  destination menu and up/down controls.
- New links put the payload in the URL fragment, which is not sent to the server.
  That is not privacy — a shared board is shared — it just keeps the payload out
  of request logs. Boards too large for a dependable link are exported as JSON.
- "Saved in this browser" appears only after a write actually succeeded. When
  storage is denied, editing continues in memory and export is offered.

## Local development

Requires Node.js `>=22.13.0`.

```bash
npm install
npm run dev
```

`tsconfig.json` excludes `.next` on purpose. Both build targets generate route
types into `.next/types/`, with incompatible shapes, so whichever ran last leaves
the other's file stale and `tsc --noEmit` then fails on generated code. `next
build` re-adds `.next/types/**/*.ts` to `include` every time it runs; `exclude`
wins over `include`, so leaving both in place is stable. Do not remove the
`.next` exclude to "resolve" the contradiction.

The same contest reaches one tracked file. `npm run build:pages` rewrites
`next-env.d.ts`, replacing the `vinext/types/augmentations` import with a plain
`reference path` to the Next route types, so a local Pages build leaves that file
modified in `git status`. Revert it (`git checkout next-env.d.ts`) rather than
committing it: the checked-in version is the one the vinext build and
`tsc --noEmit` need, and CI regenerates whatever the Pages export requires.

Use `npm run build` for a deployment build, `npm run build:pages` for the static
export that GitHub Pages publishes, and `npm test` for the full suite: the engine
and board tests, the workload/link contract, and the server-rendered HTML of
every route. `npm run lint` and `npx tsc --noEmit` run in CI alongside it. The
site uses the bundled vinext and Sites hosting structure.

## Deployment targets

GitHub Pages is the published host, at
`https://majinwakeup.github.io/TokenTier/`. The `main` branch workflow runs
`npm run build:pages` and applies the `/TokenTier` repository base path. It is
the only deployment this repository configures.

A private ChatGPT Sites copy can also be built locally with `npm run build`.
Its packaging plugin (`build/sites-vite-plugin.ts`) and hosting config
(`.openai/hosting.json`) are deliberately kept out of the repository and are
ignored by Git, so a clone has no trace of them. `vite.config.ts` loads the
plugin only if it is present and builds without it otherwise, which means
`npm run build`, `npm run dev` and `npm test` all work from a fresh clone.
Canonical, sitemap, and social-preview metadata point at GitHub Pages either
way.
