# Premium picks

Paid libraries listed in `catalog/premium.json` (React Bits Pro, Magic UI Pro and Shadcnblocks, whose 2,700+ paid blocks are listed by kind: hero, feature, pricing; its free blocks are left out) can be suggested next to the
free picks. A premium item is only worth mentioning if it looks clearly better than the free pick for that spot.

## Finding them

1. **Read the catalogue by meaning, not by word.** `node <skill>/scripts/premium.mjs index` lists every item by
   category, best sources first (a live affiliate link first, then the most popular seller by the GitHub stars of its
   free sister library). Choose items that do the part's job; a word match ("features" → "features-3") is not a
   reason. `premium.mjs "<words>"` is the old keyword search, a last resort.
2. **Look before choosing.** Many items are only numbered (`bento-33`). Shoot the seller's gallery pages with
   `node <skill>/scripts/preview.mjs shop <url> ...` (category pages such as `/docs/blocks/bento` or
   `/docs/components` show every item with a thumbnail and a one-line description), read the pictures, and pick the
   ones that suit the site: its colours, its mood, the other picks.
3. **Details for the chosen ones:** `premium.mjs describe <url> ...` gives name, description, price, the link to use
   (with Magpie's referral code when one is set) and the seller's live preview.

## Showing them

Magpie never has a premium item's code (the seller serves it only with a licence key), so it is never built into the
user's page and never one of the ideas in Options. It is a suggestion in the report:

- Only when it is clearly better than the free pick for that spot, judged by eye (the gallery shots above, or the
  seller's live preview), and suits the brand as sold: its demo copy and colours can't be changed before purchase.
- At most one per spot. Name it, say what it would add over the free pick, give the price and the link, and when the
  link carries a referral code, say it is an affiliate link.
- Never install, copy, recreate or rebuild it from its demo or screenshots. If the user buys a licence, it installs
  like any registry item and is fitted fully (keep the engine, rewrite the skin).
- When no premium item beats the free picks, say nothing about premium.

The legacy picker (references/picker.md) could also show premium tiles, filmed with the seller's Customize panel set
to the user's colours (`premium-customize.mjs`, `meta.premium = { url, price, source, affiliate, preview, embed,
customize }`); that applies only when the user asked for the picker.
