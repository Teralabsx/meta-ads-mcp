---
name: launch-paused-campaign
description: Use when the user wants to create a new Meta ads campaign, set up a sales campaign for a product, or build ads for a new market. It builds the campaign, ad set and ad, all paused, so the user can check them before anything spends. Needs the Tera Ads MCP server.
---

# Launch a paused campaign

Everything this skill creates starts paused and spends nothing until the user turns it on.

## What to ask first

- the product page link (a public https address)
- the countries or cities to reach
- the daily budget, in the ad account's currency
- the picture (a public https image address) or an existing ad to reuse
- the words: primary text and headline. Offer to draft them from the product page, but never invent an offer, discount or claim the user didn't give.

## Steps

1. Call `list_pages` and pick the Facebook Page the ad runs as. Its linked Instagram account is used automatically.
2. For a sales campaign, call `list_pixels` and pick a pixel that received an event recently. If none has, say the ad set can't optimise for purchases yet.
3. Call `search_locations` for cities or regions. Countries need only their two-letter codes.
4. If the user names interests, call `search_interests` or `search_behaviors` for their ids. Then call `estimate_audience` and show the range.
5. Call `create_campaign` with `name`, `objective="OUTCOME_SALES"` and `daily_budget` in whole units of the account currency.
6. Call `create_ad_set` with `campaign_id`, `name`, `optimization_goal="OFFSITE_CONVERSIONS"`, `pixel_id`, `conversion_event="PURCHASE"`, and the locations and interests.
7. Call `create_ad` with `ad_set_id`, `name`, `page_id`, `primary_text`, `headline`, `link`, `image_url` and `call_to_action` (for example `SHOP_NOW`).

## How to answer

List what was created, with each id, and say that all three are paused and spending nothing. Meta reviews every new ad.

To start it, the campaign, ad set and ad all need to be on. Call `resume` for each, and only when the user says to.

## Rules

- If any step fails, stop and say which one. Don't create a second campaign to try again. Reuse the one already made.
- New campaigns, ad sets and ads can't be undone in Tera Ads. They start paused, and `pause` stops them again after they're turned on.
- If the owner chose Ask me first, each step returns `pending_approval` with a `review_url`. Share the link and wait. Once the owner has approved it, call `get_change_status` with the `id` from that result: the new id is `provider_outcome.created_id`, and the next step needs it.
