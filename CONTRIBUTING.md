# Contributing

Thanks for helping. Three kinds of change are most useful.

## Add a library

1. Find its registry in the official directory: https://ui.shadcn.com/r/registries.json
2. Add `"@name": "<registry url>"` to `skills/magpie/catalog/components.json`.
3. Add a row to `skills/magpie/references/libraries.md` (what it's best at, in a few words) and to the table in
   `README.md`.
4. Check it works: from `skills/magpie/catalog/`, run `npx shadcn@4 search -q "button" -l 5` and confirm the
   new library shows up.

Only free registries are listed. A library with both free and paid items is fine; the skill installs only the free
ones.

## Improve the guidance

Better search phrasings, clearer rules for fitting components to a design system, or porting notes for another
stack (`references/adapting.md`). Keep the skill short: an agent reads it on every UI task.

## Library authors

If you maintain a listed library and want its description changed or the library removed, open an issue. It will be
done without discussion.
