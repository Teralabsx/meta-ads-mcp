# Tera Ads tools

The 29 tools your AI gets from `https://teraads.co/mcp`. The change tools follow the choice you made for the connection: make changes, ask you first, or read only.

## Your business

| Tool | What it returns | Main inputs |
|---|---|---|
| `get_business_status` | Which sources are connected (Shopify, Meta, Google and others) and when each was last checked | none |
| `get_latest_report` | Whether a Tera Ads report is ready, with how many findings and suggestions it has. The full report stays in Tera Ads | none |
| `get_store_sales` | Shopify orders and order value per completed day, by currency, with no customer details | `days` (1–30) |
| `get_profit` | Estimated profit: store sales minus returns, product cost, Meta and Google ad spend, shipping, fees and refunds | `days` (1–90) |
| `get_ads_review` | Every campaign that spent, judged on profit after this store's usual returns at the owner's own costs: losing money, around break-even, making money or too little data. Gives the store's break-even ROAS and one next step per campaign, with the tool that does it | `date_preset` (`last_7d`, `last_14d`, `last_30d`), `limit` (1–50) |
| `get_rto` | Returns (RTO) and estimated profit for each month, booked to the month the order was placed | `months` (1–12) |
| `get_checkout` | For stores on GoKwik: orders through its checkout, cash-on-delivery return rates by risk level, and where shoppers leave. Totals only | `days` (7–90) |

## Your Meta ads, live

| Tool | What it returns | Main inputs |
|---|---|---|
| `list_campaigns` | Campaigns with status and budget. Budgets are in Meta's units, which are hundredths for most currencies | `status`, `limit` |
| `list_ad_sets` | The ad sets of one campaign | `campaign_id`, `status` |
| `list_ads` | The ads of one ad set | `ad_set_id`, `status` |
| `get_ad_creative` | One ad's words, headline, link, call to action, Page, and picture or video | `ad_id` |
| `get_insights` | Spend, reach, clicks, purchases and ROAS as Meta reports them, by account, campaign, ad set or ad. Can split by age, gender, country, region or placement | `level`, `date_preset` or `since` and `until`, `breakdown`, `object_id` |
| `get_meta_performance` | Saved daily results per campaign for up to 30 days | `days` |
| `list_pages` | The Facebook Pages the ad account can advertise for, with their linked Instagram accounts | none |
| `list_pixels` | The account's Meta pixels and when each last received an event | none |
| `search_interests` | Meta targeting interests by name, with audience size | `query` |
| `search_behaviors` | Meta targeting behaviours by name | `query` |
| `search_locations` | Countries, regions, cities or postcodes by name | `query`, `location_types` |
| `estimate_audience` | Meta's estimated audience size for a targeting choice, as a range | countries, regions, cities, ages, genders, interests, behaviours |

## Changes

Everything new starts paused. One budget change can at most triple a budget or cut it to a tenth. A pause, turn-on or budget change can be undone in Tera Ads for 7 days.

| Tool | What it does | Main inputs |
|---|---|---|
| `pause` | Pauses one campaign, ad set or ad | `object_id`, `object_type` |
| `resume` | Turns one paused campaign, ad set or ad on | `object_id`, `object_type` |
| `set_budget` | Sets the daily or lifetime budget of one campaign or ad set, in whole units of the account currency | `object_id`, `object_type`, `new_budget` |
| `create_campaign` | Creates one paused campaign | `name`, `objective`, `daily_budget` or `lifetime_budget` |
| `create_ad_set` | Creates one paused ad set in a campaign | `campaign_id`, `name`, `optimization_goal`, targeting |
| `create_ad` | Creates one paused ad in an ad set | `ad_set_id`, `name`, `page_id`, `primary_text`, `headline`, `link`, `image_url` or `image_hash` |
| `duplicate` | Makes a paused copy of one campaign, ad set or ad | `object_id`, `object_type`, `deep_copy` |

## Change tracking

| Tool | What it returns | Main inputs |
|---|---|---|
| `list_recent_changes` | Changes made to the business's ads through Tera Ads, newest first, with before and after and whether each can still be undone | `limit` |
| `get_change_status` | Where one change stands: `pending_approval`, `succeeded`, `failed` or `outcome_unknown` | `change_id` |

## Your allowance

| Tool | What it returns | Main inputs |
|---|---|---|
| `get_usage` | Calls used and left this period, when the count resets (UTC) and your plan. Free: it never uses a call, and it still answers once the allowance is spent | none |

## What a change returns

- **`succeeded`**: the change was made at once, because you chose to let your AI make changes.
- **`pending_approval`**: you chose Ask me first. The result has a `review_url` where you approve or reject the change in Tera Ads. Your AI can't approve it.
- **`failed`**: Meta or Tera Ads refused it, with the reason.
- **`outcome_unknown`**: Meta didn't confirm the result. Your AI shouldn't try again. It should check `get_change_status` or `list_recent_changes`.
