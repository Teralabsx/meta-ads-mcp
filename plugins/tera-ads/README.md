# Tera Ads plugin for Claude

Run your Facebook and Instagram ads from Claude, judged on your Shopify store's real profit after returns. This folder is the plugin as listed in Claude's directory: the Tera Ads MCP server and six skills, nothing else.

- **Server:** https://teraads.co/mcp (remote, streamable HTTP). You sign in on teraads.co the first time Claude calls it; no key or token is stored on your machine.
- **Your choice per connection:** let Claude make changes, ask you first, or read only. With Ask me first, every change waits in Tera Ads until you approve it there.
- **Built-in limits:** everything new starts paused; one change can at most triple a budget or cut it to a tenth; there is no delete tool; a pause, turn-on or budget change can be undone in Tera Ads for 7 days.

## Skills

| Skill | When Claude uses it |
| --- | --- |
| [launch-paused-campaign](skills/launch-paused-campaign/SKILL.md) | Use when the user wants to create a new Meta ads campaign, set up a sales campaign for a product, or build ads for a new market. It builds the campaign, ad set and ad, all paused, so the user can check them before anything spends. Needs the Tera Ads MCP server. |
| [pause-wasted-spend](skills/pause-wasted-spend/SKILL.md) | Use when the user wants to find Meta ads or ad sets that spend money without sales, cut wasted ad spend, or pause losing ads. It lists candidates with their numbers and pauses only the ones the user picks. Needs the Tera Ads MCP server. |
| [profit-check](skills/profit-check/SKILL.md) | Use when the user asks what their Meta ads really made, whether their ads are profitable, what their profit after returns is, or why Meta's ROAS differs from what the store made. Needs the Tera Ads MCP server. |
| [refresh-ad-copy](skills/refresh-ad-copy/SKILL.md) | Use when a Meta ad is getting tired, its results are falling, or the user wants new versions of an ad's text or headline. It reads the ad and writes new versions as paused ads beside it. Needs the Tera Ads MCP server. |
| [scale-a-winner](skills/scale-a-winner/SKILL.md) | Use when the user wants to scale a winning Meta campaign or ad set, raise or lower an ad budget, or copy a winning campaign. It checks that the store is making money first, then changes the budget in steps or makes a paused copy. Needs the Tera Ads MCP server. |
| [weekly-ads-review](skills/weekly-ads-review/SKILL.md) | Use when the user asks for a weekly review of their Meta ads, how their ads did this week, what changed since last week, or what they should do next with their ads. Reads only; it suggests changes but makes none. Needs the Tera Ads MCP server. |

## Links

- Documentation: https://teraads.co/connect
- Privacy policy: https://teraads.co/privacy
- Support: https://teraads.co/support

The repository root holds the same skills for Claude Code's marketplace and other assistants; `scripts/check.mjs` keeps this copy identical to them.
