# Architecture

How the library is built, and the rules every component follows. It describes the code as it
is today; for open work see [todo.md](todo.md). New here? Build one first with
[first-component.md](first-component.md), then come back to the section you need.

**Contents:** [One source, two outputs](#one-source-two-outputs) ·
[The three layers](#the-three-layers) · [Three kinds of component](#three-kinds-of-component) ·
[Naming](#naming) · [A component's folder](#a-components-folder) ·
[What a component exports](#what-a-component-exports) · [Slots](#slots) ·
[Core blocks and our primitives](#core-blocks-and-our-primitives) · [Primitives](#primitives) ·
[Frames](#frames) · [Distribution](#distribution) ·
[Tokens, roles and fonts](#tokens-roles-and-fonts) ·
[Changing a content component's markup](#changing-a-content-components-markup) ·
[Tests](#tests) · [Gotchas](#gotchas) · [Comments](#comments)

---

## One source, two outputs

Every component is written once, as React, in `components/{bucket}/{name}/`. From that:

| Output            | Built by                | For                                       |
| ----------------- | ----------------------- | ----------------------------------------- |
| `@ucf/components` | `npm run build:package` | Any React host: Next, Puck, Remix, Astro… |
| WordPress plugins | `npm run build:plugins` | WordPress, one plugin per content type    |

## The three layers

Read from most portable to least. Each layer works without the ones below it.

1. **Tokens.** `tokens/tokens.json` built to CSS custom properties (`--ucf-color-gold`). Any
   host can read them.
2. **Markup and CSS.** The HTML a component produces, with `ucf-c-` classes, plus its
   `style.css`. Any framework or template language can output that HTML and look the same. The
   markup test's snapshot is the record of it.
3. **The React component.** One convenient way to produce that markup, for React hosts.

**WHY this order matters:** the markup is the real product. React is how we write it today. A
host that can't run React still gets layers 1 and 2: the markup snapshot in each content
component's test is the HTML to copy.

## Three kinds of component

Decided by two questions. First: **does the component's HTML need to be on the page before
JavaScript runs** (for search engines, for visitors without JavaScript, for WordPress to save
it)? Then, if it does: **is what it shows typed in by an editor, or fetched?**

- **Content (server): works without JavaScript, shows what an editor wrote.** Something people
  read: a stat, a card, a quote, a section. WordPress saves its HTML in the post.
- **Live (server): works without JavaScript, shows fetched data.** Something people read that
  changes on its own: an event list, a news feed, the degree facts. The server writes its HTML
  on each request.
- **Interactive (client): needs JavaScript.** Something people use: a degree finder, a search,
  a filter, a form. Its real UI is built in the browser.

|                 | Content component                                   | Live component                                                   | Interactive component                                                     |
| --------------- | --------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Example         | `highlight`                                         | `event-list`                                                     | `degree-finder`                                                           |
| Renders         | Server: saved in the post                           | Server: written on each request, from fetched data               | Client: the browser builds what a visitor uses                            |
| In Next         | Can be a Server Component                           | A Server Component fetches (its `client.ts`) and passes the data | Needs `'use client'`                                                      |
| Needs its HTML? | Yes                                                 | Yes                                                              | No: what a visitor uses is what its script builds                         |
| The core may    | Take props and return markup. Nothing else.         | The same: the data arrives as a prop                             | Hold state, run effects, fetch data                                       |
| Runtime imports | None (`import type` only)                           | None (`import type` only)                                        | `react`, and its own modules                                              |
| WordPress block | Static: `save()` stores the core's HTML in the post | Dynamic: `render.php` fetches and writes the whole HTML          | Dynamic: `render.php` writes a container, `view.tsx` mounts the component |
| Its markup      | Once, in React                                      | Twice: React, and PHP (`render.php`), compared by a test         | Once, in React                                                            |
| Changing markup | Breaks every saved post without a deprecation       | Free: nothing is saved (change React and PHP together)           | Free: nothing is saved                                                    |
| Non-React hosts | Copy the markup from its test snapshot              | Copy the markup from its test snapshot, and fetch the data       | Not supported; mount it as an island if needed                            |
| block.json      | No `render`                                         | `render`, no `viewScript`                                        | `render` and `viewScript`                                                 |

The kind is read from block.json (`kindOf()` in `core/hosts/wordpress/kind.ts`), so it can't
disagree with how the block is built. It is also the component's bucket (`components/live/`),
its Storybook group (`Live (SSR)`) and its inserter category (UCF Live).

**WHY a content or live core imports nothing at runtime:** WordPress's `save()` renders a
content core synchronously, once, to a string, and stores the result. Anything that varies
between renders (state, effects, data) would produce HTML that no longer matches what was saved.
A live core's HTML is written on the server, by PHP in WordPress and by a Server Component in
Next, neither of which waits for an effect. "Nothing" means no host or library code (`react`,
`@wordpress/*`, `next/*`); its own files, the types in `core/hosts/prop-definitions.ts` and the plain data in `core/design/`
(its prop definitions' shape, the compositions) are fine, since they render the same every time. A
component never imports another component: what two share goes in `core/`.

**WHY an interactive component may share its whole tree:** nothing stores its HTML, so there is nothing for a
later render to disagree with. That is what lets one stateful component run unchanged in the
WordPress editor, on the WordPress front end, in Next and in Puck.

**An accordion is content, not interactive.** So are tabs and a carousel: visitors click them,
but their text must be in the page. The core still only returns markup, with every panel in
it; a separate script (the block's `viewScript`) adds the behavior on top, and the core gets no
state or effects. The rule: **if the behavior only shows or hides what is already in the HTML,
it's content. If it fetches, computes or builds what is shown in the browser, it's
interactive.** If it fetches but the result must be in the page, it's live.

**WHY live is a kind of its own, not content with data:** the two differ in everything a bucket decides: a live block has `render.php` and
no `save()`, nothing saved to deprecate, and markup in two languages that a test must compare.
Nor is it interactive: it has no `view.tsx`, and its core may not fetch. Each of the three
buckets has its own scaffold (`npm run new:component -- --kind live`) and its own checks.

**A live component's two copies,** and what keeps them the same:

| In JavaScript                     | In PHP (WordPress)     | Compared by                 |
| --------------------------------- | ---------------------- | --------------------------- |
| `client.ts`: fetch, clean up data | `hosts/wp/client.php`  | `tests/{Name}.php.test.tsx` |
| `{Name}.tsx`: the markup          | `hosts/wp/render.php`  | `tests/{Name}.php.test.tsx` |
| `utils/`: helpers for the markup  | `hosts/wp/helpers.php` | the same test               |

**`render.php` is the markup, written as a template:** it fetches at the top, then the HTML,
with `<?php echo esc_html( … ); ?>` where values go, so a WordPress developer finds the markup
where WordPress puts it. Functions it needs (dates, text) go in `helpers.php`. Whitespace
between its tags isn't compared with React's, which writes none; each `render.php` says why
browsers don't show it there.

The test runs the real PHP under plain `php`, with WordPress's few functions stubbed
(`core/testing/live.ts`), on a saved copy of the real feed (`tests/fixtures/`), and
compares the HTML as a browser parses it. WHY written out step for step in both languages, not
left to each one's helpers: PHP's and JavaScript's differ (which entities they decode, what
counts as a space, which time zone a date is shown in), and the two must agree exactly. WHY a
date is read from its string: a `Date` or `DateTime` shows it in the zone of whatever runs it.
In the editors (WordPress and Puck) the browser fetches through the same `client.ts` and renders
the React core, so an editor sees what the page will show.

**WHY not "dynamic" and "static":** WordPress and Next already use those words for how a host
builds HTML, not for what a component does. A live
component is a WordPress dynamic block, and so is an interactive one.

**"Server" and "client" mean where the HTML a visitor needs comes from,** not which machine
runs the code. UPSTREAM: Next renders `'use client'` components on the server too, for the
first load, then the browser takes over. That first HTML is not what the visitor uses, so an
interactive component is still "client."

### A second label: where the data comes from

Kind says what a component is. **Data** says where what it shows comes from: **authored** (an
editor types it in, it arrives as props) or **live** (fetched from an API). A component that
needs its HTML in the page is content when its data is authored and live when it is fetched;
one built in the browser is interactive either way:

|                      | Authored                     | Fetched                      |
| -------------------- | ---------------------------- | ---------------------------- |
| **HTML in page**     | Content: `highlight`, a card | Live: `event-list`           |
| **Built in browser** | Interactive: a calculator    | Interactive: `degree-finder` |

## Naming

One name per component, spelled the same way in every layer:

| Layer   | Form                         | Example                                 |
| ------- | ---------------------------- | --------------------------------------- |
| Folder  | kebab-case, in its bucket    | `components/content-units/highlight`    |
| React   | PascalCase                   | `Highlight`                             |
| CSS     | `ucf-c-{name}`, BEM below it | `ucf-c-highlight__detail`               |
| Block   | `{plugin}/{name}`            | `ucf-content/highlight`                 |
| Display | Title case, short            | "Highlight" (Storybook, inserter, Puck) |

- **Content is named for what a reader sees,** a plain noun: Highlight, Quote, Card, Section. No
  suffix; how it reads goes in the description ("a fact written as a complete statement").
- **Interactive is named for the subject and the task:** Degree Finder, Tuition Calculator,
  Event Search.
- **In Storybook, a component sits under its bucket's group,** named with where it renders,
  and carries the matching tag: `Content Units (SSR)/Highlight`,
  `Content Layouts (SSR)/Call to Action` and `Live (SSR)/Event List` with `tags: [ 'ssr' ]`,
  `Interactive (CSR)/Degree Finder` with `tags: [ 'csr' ]`. The Section, Hero and Section
  Nav sit under `Page Structure`, as their folder does, with `tags: [ 'ssr' ]`. A component's
  first story is `Default`; its presets and measured checks follow it in the same file, so each
  component is one entry in the sidebar. Section colors are not separate stories; the
  Composition toolbar sets them.
- **Display names can change any time;** nothing stores them. **Block names and a content
  block's attribute names are stored in every post** that uses the block, so once a site uses
  them they are permanent. Settle them before the first deploy.

## A component's folder

```
components/{bucket}/{name}/
  {Name}.tsx             the component: props in, markup out (the markup)
  props.ts               its props: each one's type, values, default and field (below)
  frame/                 frames only (built with frame()):
    parts.ts             the content placed inside, each part's kind and class
    presets.ts           named combinations of props and parts
  index.ts               what the npm package exports for it
  style.css              reads --ucf-* only
  README.md              its object model, filled in
  defaults.ts            interactive components: default props, read by every host
  client.ts              interactive and live components: the only file that knows its API's
                         response shape
  sample-client.ts       interactive components: the same interface with no network
  sample-data.ts         live components: sample data for its stories and tests
  types.ts
  hosts/                 where the component runs, one folder per environment:
    wp/                  the WordPress adapter: block.json, index.tsx, edit.tsx, and save.tsx
                         (content), render.php + client.php + helpers.php (live), or
                         render.php + view.tsx (interactive)
    puck/                the Puck adapter: config.tsx, a plain object in Puck's
                         ComponentConfig shape
    storybook/           {Name}.stories.tsx: its props, a story per preset, and its
                         measured checks
  tests/                 every test, mirroring the folder it tests (tests/utils/…), and
                         __snapshots__/; {Name}.test.tsx, {Name}.presets.test.tsx; a live
                         component's {Name}.php.test.tsx and fixtures/
```

**Components sit in a bucket by role:** `components/primitives/` (the pieces: no block of their
own), `components/content-units/` (placed by editors, saved as HTML),
`components/content-layouts/` (the Call to Action), `components/page-structure/` (the Section,
the Hero and the Section Nav), `components/live/` (placed by editors, fetched and written by the
server) and `components/interactive/` (placed by editors, built in the browser). The bucket is
the kind, so the folder says which rules apply (save.tsx or render.php, presets or a client);
three buckets hold content components, each a role: `content-units/` are placed among other
content, `content-layouts/` are ready-made sections, a designed arrangement an editor places in
a Section to start from (the band is the Section's), and `page-structure/` is what a page is
built from rather than filled with. core/testing/suites/parity.test.tsx fails when a component
sits in the wrong one. WHY the bucket is left out of every name (block names,
`@ucf/components/{name}`, plugin.json): a component that changes kind moves folder without
breaking a site. Names are unique across buckets; scripts/plugins.cjs
(`componentDirs()`) finds a component by name and fails on a duplicate.

WHY one `hosts/` folder: the top level then holds what the component _is_ (markup,
props, parts, presets, styles), and everything about _where it runs_ is bundled in one place.
`wp/` and `puck/` are the component's **adapters** (the word list below). WHY `style.css`, not
`{Name}.css`: WordPress's build (wp-scripts) makes only a
file named `style.css` the block's front-end stylesheet; any other name becomes editor-only.

**A component's `hosts/` mirrors `core/hosts/`.** Each of its folders holds the
component's own half (its block, its Puck config, its stories); the matching folder in
`core/hosts/` holds the half every component shares. Something about WordPress is in one of the
two: `components/content-units/card/hosts/wp/` for the Card, `core/hosts/wordpress/` for every
component.

**Imports that leave a component's folder start from the repo root, `@/`.** So
`'../../../../../core/hosts/prop-definitions.ts'` is `'@/core/hosts/prop-definitions'` from
anywhere, and a primitive is `'@/components/primitives/heading/Heading'`. Imports inside a
component stay relative (`'../../EventList.tsx'`), as do imports inside `core/`
(`'../prop-definitions.ts'`) and of `.storybook/` and `tokens/tokens.json`, which are setup and data,
not library code. So do `import.meta.glob()` patterns in tests (`'../../../components/*/*/index.ts'`):
the tests read component names from the paths they return. An `@/` import of a module has no ending, as Next writes them; a stylesheet or
JSON file keeps its `.css` or `.json`; a relative import ends in `.ts` or `.tsx` (see "Gotchas").
No two modules may share a name in a folder (`props.ts` beside `props.tsx`), or an `@/` import
would match both. `npm run new:component` writes them.

The alias is defined for each tool that reads the code, kept the same by hand: `tsconfig.json`
`paths` (TypeScript and the editor), `webpack.config.js` (the WordPress plugins),
`vitest.config.mts` (the tests), `.storybook/main.ts` (Storybook) and `scripts/alias.mjs` (scripts
that load the TypeScript source in plain Node, as `npm run sync:blocks` does). The published package has
no alias: `scripts/build-package.mjs` runs tsc-alias after `tsc`, which rewrites every `@/` import
in `dist/` to a relative path and adds the `.js` plain Node needs (`resolveFullPaths` in
`tsconfig.build.json`). WHY an alias rather than package.json `imports` (`#` names): the
editor's TypeScript reliably picks up a change to `tsconfig.json`, and kept a stale answer after a
change to `package.json`'s `imports`.

Every content component follows this layout: the Card, the Highlight, the Hero and the Section.

**What every component shares is in `core/`** ([core/README.md](../core/README.md)): a
component's settings (`define/`), the token choices a setting can offer (`design/`), the parts,
presets and `frame()` that make a content component (`frame/`), how WordPress, Puck and
Storybook read it all (`hosts/`), and the tests every component runs (`testing/`). A component's folder holds only its own decisions.

**One file per kind of definition.** The props are what an editor sets on the component, the
parts are what goes inside it, and the presets are named combinations of the two. Each changes
for its own reason (a new setting, a new look, a new design), so each has its own file. WHY the
parts and presets in `frame/`: only a frame has them, so the folder marks a component built with
`frame()`; every component has props, so they stay at the top (core/testing/suites/parity.test.tsx
fails when the folder and the `frame()` call disagree). There is
no separate sample-props file: what a new one starts with is the defaults (in the props), and
what an example looks like is a preset.

**A definition file is named for what it defines:** `props.ts`, `frame/parts.ts`,
`frame/presets.ts`. The folder names the component, so the file doesn't repeat it, as in
`core/`. Files that need a name before their suffix keep the component's: `{Name}.tsx`,
`{Name}.stories.tsx`, `{Name}.test.tsx`. Files in `core/` are named the same way
throughout: `types.ts` and `prop-definitions.ts` hold what a component is written against; a
`{from}-to-{to}` file makes one translation (`wordpress/parts-to-blocks.ts`,
`puck/props-to-fields.ts`); a noun names a builder that makes a whole thing
(`wordpress/block.tsx`, `puck/config.tsx`, `frame/frame.tsx`). See core/README.md.

### The object model

A frame (see "Frames") is its props, its parts, and presets built from both:

```
Component
├─ props.ts             PROPS: each prop's key · type · options · default · field
│                       types: text, choice, number, list, links, tiles
│                       field: label · help · control · panel · hosts
├─ frame/parts.ts       PARTS: each part (title, eyebrow, image…): its kind and its class
│                       kinds (image, heading, text, link, button): core/frame/types.ts
└─ frame/presets.ts     named combinations of the two
    └─ presets          Preset: name · title · description · wpIcon · props · parts
                        a part in a preset: { part: 'title', text, level }
                        DEFAULT_PRESET: what a new one starts with, and the inserter's preview
```

Each host reads the same objects:

|           | Prop definitions                                                     | Parts                                                        | Presets                                                                   |
| --------- | -------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Component | its prop types (`PropsOf`) and defaults (`PROPS.{key}.default`)      | (its `style.css` styles PARTS)                               |                                                                           |
| WordPress | block.json attributes (`npm run sync:blocks`); the sidebar, by panel | `core/hosts/wordpress/parts-to-blocks.ts`: kind → core block | block variations; DEFAULT_PRESET is the block's template and its preview  |
| Puck      | `puckFields()` and `defaultsIn()`                                    | `core/hosts/puck/parts-to-primitives.ts`: kind → primitive   | `withPreset( name )`; `withTemplate()` starts with DEFAULT_PRESET's parts |
| Storybook | `argTypesOf()`, and the defaults as the starting args                | `core/hosts/storybook/parts-to-samples.tsx`                  | a story per preset in `{Name}.stories.tsx`                                |

The core defines the shape of each beside the code that reads it:
`core/hosts/prop-definitions.ts` what prop definitions look like (the functions above are in
`core/hosts/read-props.ts`); `core/frame/types.ts` the part kinds and the `Preset` type;
`core/frame/read-parts.ts` `resolveParts()`, which gives the mappers each part's kind and class
from the component's PARTS, at any depth of a tree, and `findPreset()`. Each mapper also maps
the Columns and Column around parts. A component's three files hold only its own data.

**A list prop holds any number of values from a list** (the Degree List's colleges). Its
options are fixed, or a function that loads them, for options an API owns and that change
without a release; each editor loads them once a page (`core/hosts/list-options.ts`). It
saves values, not labels, since a value is what an API filters by. WordPress stores it as an
`array` attribute and shows core's `FormTokenField`; Puck shows a custom field of checkboxes
(`core/hosts/puck/list-field.tsx`), since Puck has no multi-select and its configs can't use
WordPress's components; Storybook shows checkboxes, or JSON when the options load. A saved value
the options no longer include is shown as a problem in both editors, not dropped
(`core/hosts/list-options.ts`).

**A links prop holds links to Sections on the page** (the Section Nav's): each a `label` and an
`href` that is a `#anchor`. Anything else is left out when it renders. WordPress stores it as an
`array` attribute of objects. Each editor shows a text field and a picker of the page's anchored
Sections per link (`core/hosts/wordpress/controls/links-control.tsx`, the Section Nav's Puck `links-field.tsx`).
Puck fields like this draw with Puck's own `AutoField`, `FieldLabel` and `Button`, which the
site passes in (`PuckControls`), so the library doesn't depend on Puck.

**A tiles prop holds link tiles** (the Quick Links'): each a `label`, a `description` and an
`href` to anywhere. Its `max` caps how many an editor can add. WordPress stores it as an `array`
attribute of objects and shows three fields per tile
(`core/hosts/wordpress/controls/tiles-control.tsx`); Puck shows its own array field.

block.json stays a file on disk, because PHP reads it before any script runs and it is where
WordPress developers look. Its `attributes` are written from the props by
`npm run sync:blocks`; the rest is written by hand. parity.test.tsx fails while the two differ.

### Words

One word per idea, in file names, code and comments. They lean on terms developers already
know:

| Word         | Means                                                                           | Where                                       |
| ------------ | ------------------------------------------------------------------------------- | ------------------------------------------- |
| **prop**     | a value the component takes; its prop definitions describe the ones editors set | `props.ts`                                  |
| **field**    | how a prop appears in an editor: label, help, control, panel                    | `props.ts`                                  |
| **part**     | one piece of content inside a frame: its kind, and the class that styles it     | `parts.ts`                                  |
| **preset**   | a named mix of props and parts ("Card: Pathway")                                | `presets.ts`                                |
| **template** | the parts a new frame starts with: the default preset's                         | `DEFAULT_PRESET`, `withTemplate()`          |
| **mapper**   | turns parts into one host's pieces                                              | `core/hosts/*/parts.ts`                     |
| **adapter**  | the code that plugs the component into one host                                 | `core/hosts/wordpress/`, `core/hosts/puck/` |
| **host**     | a platform that renders components: WordPress, Puck, Next                       |                                             |

Other names for the same things stay where they belong: WordPress calls a preset a
**variation** and a prop an **attribute** (inside `hosts/wp/`); UCF's pages call a preset a
**design** (in comments that cite them, and in editor-facing text). A prop's key is its block
attribute, so a prop named `variant` (the Card's Look) keeps that name.

WHY stories and tests in their own folders: a component's top level then holds only what makes
it (the core, its data, its styles, its adapters), and what shows or checks it sits one level
down. Both stay inside the component's folder, so the folder still moves as one.

Each folder is self-contained, so a component can move into its own package or another repo
without untangling it from the others.

**There is no `next/` adapter.** Next's pieces go in through slots (below), so the library holds
no Next code. A host gets an adapter only when it needs something besides props, like Puck's
config object or WordPress's block files. WHY "adapter" for the code and "host" for the
platform: `hosts/wp/` is not WordPress, it is the code that plugs the core into WordPress.

## What a component exports

A component's package entry (`index.ts`, `@ucf/components/{name}`) exports what a site needs to
use it with no CMS:

| Export           | When                | Example                              |
| ---------------- | ------------------- | ------------------------------------ |
| `{Name}`         | always              | `Card`                               |
| `{Name}Props`    | always (a type)     | `CardProps`                          |
| `{NAME}_PARTS`   | it has `parts.ts`   | `CARD_PARTS`: each part's class      |
| `{NAME}_PRESETS` | it has `presets.ts` | `CARD_PRESETS`: its designs, as data |

A component built with `frame()` (core/frame/frame.tsx; see "Built with frame()") takes
`preset`, `content` and `sample` besides its props: a plain React site passes data
(`<Card preset="pathway" content={ { eyebrow: 'Transfer' } } />`) and gets the preset's props and
parts, filled. WHY not a stored `preset` attribute in the CMSs: there an editor changes the
content, so it must stay inner blocks or a slot; a preset only starts it.

core/testing/suites/exports.test.ts checks every component's entry. WHY the name in the constant:
a site imports several components' parts into one file. `@ucf/components/react`
(core/frame/) turns a preset into content for a plain React site, as WordPress's
variations and Puck's `withPreset()` do in theirs; core/testing/suites/react.test.tsx renders
every preset that way. The Section also exports `COMPOSITIONS`, the choice any component's
props can offer.

## Slots

A slot is a prop that takes something each host provides. The core never checks which host
it is in.

| Slot                                    | Next passes                           | WordPress passes                                  | Puck passes |
| --------------------------------------- | ------------------------------------- | ------------------------------------------------- | ----------- |
| an area (`content`, the Hero's `media`) | nothing (`<div>`, or the area's `as`) | its inner-blocks element; the Hero's image picker | its slot    |
| text                                    | a string                              | a string in `save()`, a field in `edit()`         | a string    |
| `client`                                | a client for its API                  | nothing (default client)                          | nothing     |

A slot only covers what was made a slot. A core that imports `next/link` directly is tied to
Next, and the WordPress build fails on it.

## Core blocks and our primitives

**If a WordPress core block saves just a plain HTML element, use core. If it
needs structure WordPress invents (wrappers, layout classes, inline styles, settings that
change its markup), we own it**, as a component here with the same markup in every host.

| Use core: it is just the element                 | Own it: structure we must control                  |
| ------------------------------------------------ | -------------------------------------------------- |
| Paragraph, Heading, List, Quote, Separator, Code | Section (in place of Group)                        |
| Table (styled by `elements.css`; see below)      | Cover / Hero, Buttons and Button, Image and Figure |
| Columns and Column (a primitive in Puck)         |                                                    |
| Accordion (a primitive in Puck)                  | Media and text, Gallery, Details, Tabs             |

- **WHY core for plain text:** Paragraph, Heading and List save bare `<p>`, `<h2>`, `<ul>`, the
  same elements Puck and Next render, so they are already at parity, and rebuilding their
  editing (levels, anchors, splitting, pasting) would gain nothing. In WordPress they stay core
  blocks, which the theme styles. Puck has no core blocks, so each is also a primitive Puck
  editors place (the Separator, Code, Quote, Pullquote, List, Table and Accordion), whose CSS reproduces
  the theme's and, through `scripts/core-css.mjs`, becomes it (see "Primitives").
- **WHY our own for the rest:** core's markup carries wrappers and classes we don't choose,
  global styles inject inline CSS, its design controls let editors break the system, and
  WordPress changes it between releases. A core block and a Puck component can never share a
  markup test; ours can (`core/testing/suites/parity.test.tsx`, `core/testing/suites/blocks.test.tsx`).
- **Own the block, borrow the editor pieces.** A primitive's `edit` uses Gutenberg's editor
  components (`RichText`, `LinkControl`, `MediaUpload`), so editors keep the familiar tools,
  while `save()` writes our markup. Our Image keeps `wp-image-{id}` on the `<img>`, so WordPress
  still adds responsive sizes and lazy loading when it renders the page.
- **Edge cases:** Table stays core (rebuilding a table editor is a large job); own only a special
  one, such as the theme's Comparison table. Block bindings started as core-block-only; check
  current support for custom blocks before a design relies on them.
- **Keep core out of the way:** allow only core's text blocks plus ours (`allowedBlocks` on our
  containers, the `allowed_block_types_all` filter in the plugin), and turn off core's design
  controls (custom colors, font sizes, spacing, borders) so editors pick our variants.
- **The cost:** our primitives' saved markup is ours to keep stable, with a deprecation when it
  changes. Keep it minimal and semantic; the stored-markup snapshots catch any change.

**Not shadcn or Tailwind for saved blocks.** A block saves its classes into every post. Utility
classes put the styling in the saved markup, so restyling would invalidate posts and need a
deprecation each time; our named classes leave the styling in CSS. Interactive widgets (dialogs,
menus, comboboxes, React-only tabs) may use Radix, unstyled, with our CSS: they are built in the
browser and nothing is saved. Content that only shows or hides what is already in the HTML (tabs
and accordions with editorial text) stays a content block with a small script on top (the
Interactivity API in WordPress), per "Three kinds of component".

## Primitives

**Core blocks are for content editors. The markup a component owns is built from our own
primitives**, in `components/primitives/`, the bucket beside `content-units/` and `interactive/`. A frame's open content area is editor
content, so in WordPress it holds core blocks (see "Frames").

| Who                                 | In WordPress                    | In Puck and Next |
| ----------------------------------- | ------------------------------- | ---------------- |
| A content editor, or a frame's area | Core blocks (Button, Image…)    | Our primitives   |
| A component's own markup (the Card) | Our primitives, in their markup | Our primitives   |

- **A primitive is a component:** a core, a `props.ts`, `style.css`, stories, a markup
  test and a Puck config, where Puck editors place it, since Puck has no core blocks. Its Puck
  fields, its story controls and their defaults are built from its props, as a content
  component's are; its sample is its props' defaults. The Image's sample picture is also the
  stand-in wherever a component needs one (`IMAGE_SAMPLE`). It has **no WordPress block**:
  WordPress editors use core's equivalent. Instead it has `hosts/wp/edit.tsx`, its editing
  version, which our blocks' `edit()` renders where their `save()` renders the plain primitive.
  With no block, its `style.css` reaches WordPress only through each block that uses it: that
  block's `hosts/wp/index.tsx` imports it before the component's own `style.css`
  (`core/testing/suites/parity.test.tsx` fails when one is missing).
- **Its settings are core's.** Props are named after the equivalent core block's attributes
  (the Button's `text`, `url`, `linkTarget`, and core's Fill and Outline styles), and its editing
  version uses core's tools (`PlainText` or `RichText`, `LinkControl`, `MediaUpload`). An editor
  who knows core's Button knows ours, and content can move between them.
- **Its markup and styles are ours,** from our tokens, the same in every host. Core blocks an
  editor places are styled by the theme. Where a primitive stands in for a core block, its CSS
  is also the theme's for that block: `scripts/core-css.mjs` rewrites it for core's markup
  (`.ucf-c-button[data-variant="outline"]` as `.wp-block-button.is-style-outline >
.wp-block-button__link`, our roles as the theme's) into the theme's kit,
  `dist/theme/_core-blocks.scss`. A selector or token it can't map fails the build. It maps the
  Button, List, Table, Quote, Pullquote, Separator, Code and Accordion. In WordPress the layout
  spaces blocks, so a block's own top and bottom margins are left out (not the Accordion Items',
  which a hairline separates); and where core's CSS for a block loads after the theme's at the
  same specificity, each rule names the block's class twice. A block with parts of its own (the
  Accordion Item) maps each `__part` class to core's class for it.
- **The dependency goes one way:** components import primitives; primitives never import
  components. Both import `core/hosts/prop-definitions.ts` and the Puck helpers in `core/hosts/puck/`, which import no component,
  so nothing loops back.
- **A primitive with no content of its own stays a plain component** (the Button, Heading,
  Image, Paragraph): it takes settings and renders one element, with nothing for a host to fill,
  so it needs no `frame()`. Its editing version for our blocks stays its own
  `hosts/wp/edit.tsx`.
- **WHY primitives rather than each component drawing its own:** one Button in every component
  is what stops buttons and inputs drifting apart.
- **The cost:** a component saves its primitives' markup inside its own. Changing a primitive's
  markup changes every saved block that uses it, so keep primitives small and plain, restyle in
  CSS (which never touches saved posts), and when the markup must change, keep the old version
  (`Button.v1.tsx`) and give every block that uses it a deprecation. The stored-markup snapshots
  fail for each one, so none is missed.
- **Not for behavior.** Interactive pieces (a combobox, a dialog) take their behavior from an
  unstyled library in interactive components only; not chosen yet (docs/todo.md). A primitive
  that only shows or hides its own content (the Accordion) has a plain-DOM `behavior.ts`, as the
  Section Nav does, which a React host runs from an effect. In WordPress core's block runs its own.
- **A primitive that holds content is built with `frame()`,** with `kind: 'primitive'` and no
  block (the Columns and the Column, the Accordion and the Accordion Item). Its content area is where a host puts content, so in Puck
  the slot renders as that element: the Columns's slot is its grid, and each Column dropped in
  is a grid item. Its settings are a `props.ts`, as a content component's are.
  In Puck a host uses the Columns through `withColumns( 'Column' )` and the Column through
  `inColumns( 'Column' )`, naming the key it registered the Column under: only Columns go in a
  Columns, picking a distribution adds the empty Columns it names (never removing one), and a
  Column can't hold a Column. It uses the Accordion through `withItems( 'AccordionItem' )`: only
  Accordion Items go in, and a new one starts with two. An Accordion Item's slot is its answer.
  WHY not core's names for the Columns: it lays out on a 12-column grid with five named
  distributions (P1's names), plus `1:auto` for a main side and an aside as wide as its content,
  not free widths, so every page lines up. WordPress editors place
  core Columns instead, which the theme styles (docs/todo.md).

## Frames

A content component is one of two shapes:

| Shape     | What it owns                                  | Its content                                  | Examples                                                               |
| --------- | --------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| **Fixed** | Its markup, its parts as fields, how they fit | Fields (attributes in WordPress, Puck props) | examples/fixed-card                                                    |
| **Frame** | The box: layout, band, image, rule, spacing   | Open: inner blocks in WordPress, a Puck slot | Section, Hero, Highlight, Card, Call to Action; examples/flexible-card |

- **A frame renders its content in one element,** its `content` area (`area()`, "Built with
  frame()"). WordPress passes its inner-blocks
  element (in `edit()` and `save()`), Puck its slot, plain React a `<div>`. The markup is the
  same in every host, and each host's editing area is the frame's own element.
- **A new frame starts with a template, never a lock.** WordPress: `useInnerBlocksProps( props,
{ template } )` with core blocks. Puck: `withTemplate()` from the frame's Puck config, with the
  library's primitives under the keys the README gives (`Heading`, `Paragraph`, `Button`,
  `Image`). The plain Puck config starts empty, because a host may register the primitives
  under other names. Editors may change, move or remove anything in it.
- **Presets are data.** Where a frame has several named designs (the Card's story, next step,
  audience, pathway and media cards; the Highlight's statement, key figure, bracket, side rule
  and centered), they are presets, in one list, `presets.ts`: each is the frame's props plus its parts, and `DEFAULT_PRESET` is
  the one a new frame starts with. A preset's parts are a tree: a design that sets parts side by
  side puts them in Columns and Column (`NodeOf` in core/frame/types.ts), and `content` still
  takes each part by name, at any depth. WordPress registers each as a block variation
  (core/hosts/wordpress/parts-to-blocks.ts maps parts to core blocks), Puck builds each
  with `withPreset( name )` (core/hosts/puck/parts-to-primitives.ts maps them to primitives),
  and the stories render them. A new preset is a new entry; tests check each reaches both hosts,
  names an icon WordPress has, and uses only the frame's own props.
- **Parts are named by class.** Where a part has its own look (the Hero's title, the Highlight's
  statement), the template sets a class on it (`PARTS`, in `parts.ts`) in both hosts: core's
  "Additional CSS class(es)" in WordPress, the primitive's CSS class field in Puck. The frame's
  CSS styles it as `.ucf-c-{frame} .ucf-c-{frame}__{part}`, two classes, so it wins over the one
  class a core block or a primitive styles itself with.
- **The cost:** nothing makes a Hero have a title or a Highlight a source, an editor can remove the
  class, and nothing else can read the parts as fields. Choose fixed when something must read a
  part (a listing, search) or the design depends on how parts fit (the fixed card's image bleed
  and whole-card link, in examples/fixed-card); choose a frame when the content is meant to vary.
- **Tests:** a frame's markup test renders content through its `content` area; blocks.test.tsx checks
  each frame saves and reads back blocks placed inside it; puck.test.tsx checks each template
  names primitives that exist and sets every prop they have.

### Built with frame()

A content component's `{Name}.tsx` is a plain React component, passed to
`frame()` (core/frame/frame.tsx) with what it is (slug, title, kind, `wpIcon`, props,
parts, presets; `ComponentDefinition` in core/frame/types.ts). That gives back a
React component that works on its own, presets included, and `{Name}.port`: the definition, and
`Frame`, the same markup with its areas open for a host to fill.

```tsx
function CardMarkup( { variant, children, area, ...props }: FrameProps< typeof PROPS > ) {
	return (
		<div className="ucf-c-card" …>
			{ area( 'content', { className: 'ucf-c-card__content' }, children ) }
		</div>
	);
}

/** A box with any content inside. … */
const Card = frame( CardMarkup, { slug: 'card', title: 'Card', props: PROPS, parts: PARTS, … } );
export default Card;
```

WHY the component first and frame() last: it reads as the React component it is, as
`memo( Card )` would. WHY a named `const Card`: a hover on `<Card` then lists its props, each
with its values, and the doc comment above it. The props follow the presets: `preset` takes only a preset's name, and
`content` only the parts that preset holds, so `<Card preset="pathway" content={ { tag } } />`
is a type error (the tag is the media tile's). WHY `as const` on `presets.ts`: it keeps the
names and parts exact for those types. An area is where content goes: a `<div>` on a React site, or the element a
host passes (`<Card.port.Frame areas={ { content: InnerBlocksArea } } />`). Hosts fill the one
named `content`. WHY areas on the port, not props: a host-only piece then never appears in the
React API, so every prop a React site sees means something there. WHY `area`
a function, not an `<Area>` component: it needs no React context, so nothing happens that the
file doesn't show. The component may not use hooks: WordPress saves its markup.

An area may name its element on a React site with `as` (the Hero's image area is an
`<Image>`), and `area.hosted( name )` says whether a host fills it (the Hero shows its image
frame while WordPress's picker is in it). A block's own edit.tsx passes its extra areas:
`blockEdit( Hero, { areas: { media: ImagePicker } } )`, and the picker reads the block with
`useBlock()`. A component with no designs (the Section, the Hero, the Call to Action) has an
empty `PRESETS` and a `DEFAULT_PRESET` outside it: what a new one starts with, and no variations
or Design picker. The Call to Action's is a tree: its text in one Column, its buttons beside it,
which WordPress inserts as core Columns and Puck's `withTemplate()` as the Columns primitive.
It draws no band: an editor places it in a Section, usually the page's one gold band.

The rules that keep frame() small: an area is a name, a class and its children, nothing more; the
port is plain data plus `Frame`; frame() takes no per-component options (a need one component
has goes in its own file).

### One definition, one translator per environment

Each environment has one translator that turns any framed component into its
integration, reading its port:

| Environment | Translator                                                                      | A component's file becomes                                 |
| ----------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| React site  | `frame()`, core/frame/frame.tsx                                                 | `const Card = frame( CardMarkup, { … } )` in Card.tsx      |
| Puck        | `puckConfig()`, core/hosts/puck/config.tsx                                      | `puckConfig( Card )` in hosts/puck/config.tsx              |
| WordPress   | `blockEdit()`, `blockSave()`, `blockSettings()`, core/hosts/wordpress/block.tsx | one line each in hosts/wp/edit.tsx, save.tsx and index.tsx |

WHY one translator per environment, not one file for all: the component and its port are plain
data and React, safe to import anywhere; WordPress's code must never reach the npm package,
nor Puck's the plugins. WHY translators, not each component's own adapter code: a fix or a new
editing feature lands in every component at once.

Every component keeps its `hosts/` folder, with each environment's usual files: for a
block, `block.json`, `index.tsx`, `edit.tsx` and `save.tsx`, each a one-line call to the
translator. WHY not generate them away: they are signposts. A WordPress developer finds the
files WordPress documents, where they expect them, and `save.tsx` is where to look for what a
post stores (and where its deprecations go). WHY overrides go there, not in the definition: a
need one component has is handled in its own file (wrap or replace the call); only a need several
components share becomes a definition option, so the definition doesn't grow into a language of
its own. An interactive component's folder also holds what is truly its own (`render.php`,
`view.tsx`, its settings).

### How content reaches a frame

A frame has three layers, designed from the React render out:

```
hosts          each environment stores one layer: data, or open content
     │
content        preset + content → the preset's parts, filled        (core/frame/frame.tsx)
     │ children
frame          the component: the box, and whatever is inside it    ({Name}.tsx)
```

The frame renders all markup, whatever stored the content, so the markup is the same either way.
The content layer is the React API (`<Card preset="pathway" content={ { … } } />`); each
environment is a way to produce the frame's props:

| Environment | Stores                                                                              | Renders through       |
| ----------- | ----------------------------------------------------------------------------------- | --------------------- |
| React site  | props: `preset`, `content`, or `children`                                           | content, or the frame |
| Puck        | `preset`, `content` (a field per part), or `blocks` (a slot, for the "Open" design) | content, or the frame |
| WordPress   | inner blocks (a preset inserts the starting ones)                                   | the frame             |

WHY inner blocks in WordPress: an editor changes the content there, and a static block's
content has to be blocks or attributes with an editing UI for each part. Pattern overrides are
an option to try (docs/todo.md).

## Distribution

### npm: one package

`@ucf/components`, one version, a path per component (`@ucf/components/highlight`,
`@ucf/components/degree-finder`, `…/puck`), and one stylesheet, `ucf.css`: tokens, compositions,
the component layer and every component's styles. A site imports it once.

**WHY one package, not one per component:** a package per component costs a version, a
changelog and release tooling per component, and lets components drift onto different
versions of the tokens. Keep every component folder self-contained, so splitting into
per-component packages later is a move, not a rewrite.

**WHY `"private": true`:** nothing publishes yet. Remove it when the release job exists.

`dist/` is ES modules (`dist/package.json` sets `"type": "module"`). It is not committed.

### WordPress: one plugin per content type

`plugins/{plugin}/` is a plugin: its main PHP file, and `plugin.json` listing the components
whose blocks it ships. `build:plugins` builds each into `plugins/{plugin}/build/`.

| Plugin        | Blocks                                                 |
| ------------- | ------------------------------------------------------ |
| `ucf-content` | `ucf-content/section`, `ucf-content/highlight`         |
| `ucf-degrees` | `ucf-degrees/degree-finder`, `ucf-degrees/degree-list` |
| `ucf-events`  | `ucf-events/event-list`                                |

- **The plugin owns its list,** so a plugin's contents are readable in one place. The build
  fails if a component with an `hosts/wp/` is in no plugin or in two.
- **Each block is namespaced by its plugin,** so blocks from different plugins never clash and
  the name says where to look.
- **`plugins/shared/shared.php` is copied into every plugin** as `build/shared.php`, so each
  plugin installs on its own. With two active, the first copy loaded wins and the second is a
  no-op; keep it backward compatible.
- **Every plugin carries `base.css`** (tokens pointing at the theme, and the component layer)
  under one style handle, so it loads once.

**A plugin with a `release` in its `plugin.json` ships through another repo.** A published GitHub release
whose tag matches the version in `package.json` (`v1.2.0` or `1.2.0`) runs
`.github/workflows/release.yml`. It builds every plugin,
writes each one with a `release` into the named `folder` of the named `repo`, and opens a pull
request against that repo's default branch. A release marked pre-release opens a draft. The release repo's main file requires
`{folder}/{plugin}.php`. Its version and releases stay its own. `ucf-events` ships into
`UCF/UCF-Events-Plugin`, under `blocks/`.

- **A pull request opens only when the built files differ from the default branch.** The comparison is of
  the build, not the source. A change to `shared.php`, `base.css` or `editor.css`, or a bundled
  dependency, changes every plugin.
- **The comparison is with the default branch, not the last pull request.** While one is unmerged, the
  next release opens a second that includes it. Merge the newer one and close the older.
- **Re-running a release updates its branch** (`ucf-components/{tag}`) and its open pull request.
- **The pull request lists the commits since the previous version tag** that touched a file the plugin's
  blocks import (from their `hosts/wp/`, through core and primitives), its own folder, or
  `plugins/shared` and `tokens` (`changePaths()` in `scripts/release-plugins.mjs`). A
  primitive's commits appear only for plugins whose blocks use it.

How to cut a release, merge its pull requests and set up a release repo is in
[releasing.md](releasing.md).

**WHY a folder, not the repo's root:** a release repo can be an existing plugin with its own
main file, as UCF-Events-Plugin is.

**Every plugin has a `release`, and is tested in it.** `npm run setup` clones each release repo
and the block theme into a development WordPress (`WP_CONTENT_DIR` in a local `.env`; template:
`.env.example`). `npm run deploy` (or on every change, `npm run deploy:watch`) writes each
plugin's build into its repo's `folder` there, as a release does; a repo that isn't installed is
an error, not a standalone copy. The same commands copy the npm package into a local React
site; see "Working against local sites" in the README. `npm run release:temp` still zips each
plugin on its own, for a site without its release repo.

**A plugin active twice loads once.** Each plugin's main file declares its functions inside
`ucf_components_claim()` (`plugins/shared/shared.php`): the first copy loaded claims the name,
and a second skips itself with an admin notice instead of failing with "Cannot redeclare".

**A block's description ends with where it came from:** after a blank line, the WordPress
plugin that loaded it and its version, then the library it was built from (`@ucf/components
1.2.0`, from the build's `library.json`).

### Versions

| What                  | Version                                   | Who sets it                              |
| --------------------- | ----------------------------------------- | ---------------------------------------- |
| The npm package       | `package.json`, semver; the release tag   | Bumped here for each release             |
| A plugin release repo | Its own (UCF-Events-Plugin is on 2.x)     | Its maintainers, when they cut a release |
| A built block         | `block.json` `version`: a hash of its CSS | The build                                |
| A component           | None                                      |                                          |

- **A breaking change in any component is a major version of the package:** a removed or
  renamed prop or export, or saved markup ("Changing a content component's markup").
- **A plugin's version follows its own repo.** The release pull request names the package
  version it was built from and lists what changed, and the repo's maintainers choose the bump.
  Saved posts are protected by block deprecations, not by version numbers.
- **A block's version only busts caches.** WordPress adds it to the block's stylesheet URL.

**WHY no version per component:** neither host installs a component on its own. npm sites install
the package and WordPress sites install plugins, so a component version would be one more number
to keep with nothing reading it. Split the package before giving components versions
("npm: one package").
**WHY the package version isn't in a block's version:** every release would change every
plugin's files, and every release repo would get a pull request.

## Tokens, roles and fonts

**Component CSS reads `--ucf-*` names only, never `--wp--preset--*`.** That is what lets one
stylesheet work in every host.

**Plain elements are the host's, with one opt-in.** Components style only their own classes;
headings, body copy and links are styled by the host (the block theme in WordPress). For React
hosts, `@ucf/components/elements.css` gives them the theme's element styles, scoped to a Section
or `.ucf-elements` and at zero specificity, so it never restyles a site's own chrome or beats a
component. Storybook and the Puck demo load it.

**Element styles are data, like the roles.** `tokens/elements.json` holds them in theme.json's
own shape (`elements.h2.typography.fontSize`), naming tokens (`{font-size.heading-2}`) and roles
(`{role.link}`). `npm run build:tokens` (scripts/elements.mjs) writes them twice: as
`dist/tokens/elements.css` for React hosts, and as `styles` in the theme's kit
(`dist/theme/theme-json.json`), which the theme's `check:tokens` compares with its theme.json.
What theme.json can't express (underline thickness, `text-wrap`, colors on `p` and `li`) sits in
each element's `css` entry: React hosts get it, and the theme writes its own in SCSS, reading the
same tokens (`custom.link-underline` and the rest).

**Layout widths are tokens too** (`tokens.json` `layout`: `content` 720px, `wide` 1240px, read as
`--ucf-layout-content` and `--ucf-layout-wide`). In WordPress they point at the active theme's
own `--wp--style--global--content-size` and `wide-size`, from its theme.json `settings.layout`,
so the Section's Default (wideSize) and Constrained (contentSize) widths are always the theme's. Elsewhere they are the token
values, which match the UCF block theme.

- **Tokens** (`--ucf-color-gold`) hold values. React hosts get the values in `ucf.css`. WordPress
  gets `base.css`, in which each token points at the theme's preset
  (`var(--wp--preset--color--gold, #EDB80D)`), so the active `theme.json` wins.
- **Roles** (`--ucf-accent`, `--ucf-body`, `--ucf-muted`, `--ucf-line`) say what a color is
  _for_, on whatever background a component sits on. Components read a role first and fall
  back to a token: `var(--ucf-accent, var(--ucf-color-gold))`.

### Roles are data in tokens.json

`tokens.json` is in the W3C Design Tokens format (DTCG): `$value`, `$description`,
`"{color.gold}"` references, UCF's own fields under `$extensions["edu.ucf"]`. Besides the
primitives it has two role groups, both references to colors and never values:

- **`treatment`**: `light`, `dark`, `gold`. Each gives every role a color. Every treatment
  defines the same roles; the build fails otherwise.
- **`composition`**: `light` (Light - Default), `alt` (Light Alt), `dark` (Dark), `dark-alt` (Dark Alt),
  `gold` (Bold Gold). A background, a text color and a treatment (in `$extensions`), plus an
  optional `raised` override. Each Alt shares its treatment with its base but not its
  background, and overrides `raised` so a panel still shows on it.
- **The slug `alt` stays `alt`,** not `light-alt`: the block theme saves it in posts as the
  `is-style-alt` class.
- **A composition names other compositions for the surfaces inside it** (in `$extensions`).
  One mechanism, two surfaces:

    | Surface | Is                                               | Named by                                                       |
    | ------- | ------------------------------------------------ | -------------------------------------------------------------- |
    | `panel` | An object set on the section (the Degree Finder) | Bold Gold → Light Alt. Others name none.                       |
    | `bar`   | A control bar inside it (the finder's footer)    | Light, Light Alt, Bold Gold → Dark; Dark, Dark Alt → Light Alt |

    The build writes the named composition's roles as `--ucf-panel-{role}` and `--ucf-bar-{role}`,
    and the component layer turns them into `--ucf-c-{role}` (panel first, for `ucf-c-panel`)
    and `--ucf-c-bar-{role}`. So a finder on gold looks exactly as on Light Alt, and its footer is
    black on light sections and gray-050 on dark ones, with no roles of their own.
    WHY one mechanism: each is "a surface that uses another composition's roles". A new kind of
    surface is a new row in build-tokens.mjs, not a set of new roles in every treatment.
    A composition that names no panel sets each panel role to `initial`, so a Dark section
    inside a Bold Gold one does not inherit Light Alt panels.

Who sets the roles:

| Host          | Outside a section                       | On a section                                                                                           |
| ------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Next, Puck, … | `ucf.css` sets the light roles          | `ucf.css`: `.ucf-composition-dark` …                                                                   |
| WordPress     | Unset; components use the light default | The Section block: `base.css`'s `.ucf-composition-dark` …; or the block theme's own `.is-style-dark` … |

**The Section owns sections** in every host. In WordPress it is the `ucf-content/section` block,
which saves `ucf-composition-{slug}` exactly as Puck and Next render it, and the plugins'
`base.css` carries those classes, so it works on any theme. WHY not the block theme's Section
(a core/group variation): this library manages the section so its markup and settings match
in every host.

**The light roles stay off `:root` in WordPress:** outside a Section the theme decides what the
page is. The block theme sets roles for its own `.is-style-*` sections from this file too: the build writes `dist/theme/` (the role and composition maps as Sass, the composition
labels as JSON, the presets its `theme.json` must hold), and the theme's `npm run sync:tokens`
copies it into its `tokens/`, so both read the same values. Its `npm run check:tokens` fails
while its `theme.json` disagrees.

**`npm test` checks the roles,** in `scripts/tokens.test.mjs`: every text role clears 4.5:1
on its field and on a raised panel, every label on its fill, every control edge 3:1; and every
role a component's CSS reads is one `tokens.json` defines.

**WHY our own script, not Style Dictionary:** three treatments and five compositions don't
need it. The file is in the format Style Dictionary and Terrazzo read, so moving to one is a
change of build tool, not of data.

### The component layer: one class, every role

Components never read `--ucf-accent` and its fallbacks directly. The build writes the component
layer (part of `ucf.css`, and of WordPress's `base.css`), which sets `--ucf-c-{role}` for every
role on one class, each already resolved with its fallback. A component puts that class on its outer element, and every element inside
inherits the roles: the section's, unless the component is a panel.

| Class          | For                                                    | `--ucf-c-accent` is                                |
| -------------- | ------------------------------------------------------ | -------------------------------------------------- |
| `.ucf-c`       | Sits on the section: a stat, a quote, a heading        | The section's accent, or light's default           |
| `.ucf-c-panel` | Paints its own ground: the Degree Finder, a boxed card | The panel accent, then the section's, then light's |

That split is why, on Bold Gold, a Highlight draws a black rule (gold's own accent) while the
Degree Finder shows Light Alt inside (gold's panel composition).

The component layer reads roles and never sets them, so WordPress loads it too, in `base.css`,
without competing with the theme.

**Making a component role-aware:**

1. Decide whether it sits on the section or paints its own ground, and put `ucf-c` or
   `ucf-c-panel` on its outer element, next to its own `ucf-c-{name}` class.
2. Read colors only as `var(--ucf-c-{role})`: no fallbacks, no `--ucf-color-*` for anything
   that should follow the section. A new role in `tokens.json` reaches it with no edit.
3. Check it on every section with Storybook's Composition toolbar. `npm test` already checks
   that every `--ucf-c-*` it reads is a role, that it carries one of the two classes, and the
   contrast of every role pair.

`ucf-c` and `ucf-c-panel` are reserved: no component may be named `panel`.

- **Fonts are loaded by the host page,** never by the library. The token names the family;
  the theme (or the Next layout, or Storybook's `preview-head.html`) loads the files. Content
  components inherit their body font from the page so they fit wherever they're placed.

## Changing a content component's markup

What a content core returns is stored in every WordPress post that uses its block. Changing
it makes those blocks invalid. So:

1. Treat it as a major version.
2. Copy the old markup into a frozen component (`Highlight.v1.tsx`) and add a `deprecated` entry
   in `hosts/wp/index.tsx` that renders it.
3. Only then update the snapshot (`npx vitest run -u`).

`npm test` fails on any markup change so this can't happen by accident. Interactive components have
no such rule: nothing is saved.

**Before the first release, the steps don't apply:** no site has saved the markup yet, so a
deprecation would have nothing to migrate. Update the snapshot directly until then.

## Tests

Vitest runs two kinds of project (`vitest.config.mts`): `npm test` runs `unit`, in Node, and
`npm run test:stories` runs `storybook:*`, every story in headless Chromium on every
composition at three widths. They are separate because the browser is slow to start. Run both
before committing a change to a story, markup or CSS.

The tests in `core/testing/suites/` find every component on their own, so a new one is
covered with nothing to add.

- **Block round-trip** (`core/testing/suites/blocks.test.tsx`): every block is created, serialized as a post
  stores it, parsed back and checked with `isValidBlockContent()`, the editor's own test, plus a
  snapshot of what a post stores. WHY not the parsed block's `isValid`: `parse()` quietly
  migrates mismatched markup through `deprecated` and reports it valid. WHY the snapshot: a
  renamed class passes the round-trip while invalidating every saved post.
- **WordPress and Puck parity** (`core/testing/suites/parity.test.tsx`): every component has a block, a Puck
  config and stories; the block attributes, Puck fields and Puck defaults name the same props;
  and a content block saves the same markup Puck renders.
- **Markup contract** (`highlight/tests/Highlight.test.tsx`): WordPress's serializer and React DOM produce the
  same HTML, and it matches the snapshot. Every content component needs one.
- **Data client** (`degree-finder/tests/client.test.ts`): what it requests and what it keeps, with a fake
  `fetch`. Every interactive and live component's client needs one.
- **Live markup contract** (`event-list/tests/EventList.php.test.tsx`): under plain `php`, on a
  saved copy of the feed, the real `client.php` keeps the same events as `client.ts`, and the
  real `render.php` writes the same HTML as the React core, case by case; and `render.php`
  fetches once and caches.
  Every live component needs one ("Three kinds of component"). Skipped where `php` isn't
  installed; CI has it.
- **Puck configs** (`core/testing/suites/puck.test.tsx`): each config fits Puck's own `ComponentConfig`
  (checked by `npm run typecheck`), and its `render` gives the same markup with Puck's extra
  props (`id`, `puck`, `editMode`) as without. Add every new config to the file's list.
- **Every story is a test, on every composition and width** (`@storybook/addon-vitest`): five
  compositions (from `tokens.json`) at 1280, 780 and 360 pixels wide, as the block themes test.
  It must render without error and with no accessibility violation, because preview.ts sets the
  a11y add-on to `error`. WHY every composition: the same component reads different colors on
  each, so passing on Light proves nothing about Dark. `.storybook/vitest.setup.ts` fails a story
  that didn't render inside its project's composition, since a check on the wrong section
  passes. A story that needs the network is tagged `!test` (the Degree Finder's Live Data).
  Every component needs stories that cover its states.
- **Prove a new test can fail.** Break the code it covers, watch it go red, restore.

The accessibility check reads each story's rendered state, not what happens after a click or a
key. Behavior tests (keyboard, focus, announcements) are on the to-do list, as story `play`
functions so they run in the same real browser.

The block round-trip covers what the editor would flag on a saved post. A block's behavior in a
running WordPress (render.php against real WordPress, the plugin's PHP) is still checked by
hand; a live block's render.php runs only against stubs. Never verify a block
through the front end: an invalid block still renders there. Ask the editor's store
(`wp.data.select( 'core/block-editor' ).getBlocks()`).

## Gotchas

Things in the tools that look wrong and aren't. Don't "clean them up".

- **`@wordpress/scripts` 37 runs Vitest, not Jest.** `test-unit-js` needs `vitest`
  installed; `test-unit-jest` is the legacy path.
- **`@wordpress/block-editor` doesn't list its type files.** `tsconfig.json`'s `paths` points
  at them.
- **`@wordpress/blocks` types `example.attributes` as the attribute schema,** not values.
  The Highlight block casts.
- **`PlainText`'s generated types have no props.** The Highlight edit casts it.
- **The editor canvas is an iframe with its own `Element`.** `instanceof Element` is false
  for anything inside it; check for `closest()`.
- **The webpack config finds wp-scripts' copy plugins by constructor name.** wp-scripts
  requires its own copy of those classes, so `instanceof` against ours doesn't match.
- **JSON imported by a published module needs `with { type: 'json' }`.** Bundlers don't
  care; plain Node refuses without it.
- **An `@/` import has no ending; a relative one ends in `.ts` or `.tsx`.** The package build
  (`tsc`) rewrites `.ts` and `.tsx` to `.js` only in relative imports, and refuses a `.ts` or
  `.tsx` ending on any other (TS2877). So an `@/` import names no ending: TypeScript, Vite and
  webpack find the file, and tsc-alias adds `.js` when it rewrites `dist/`.
- **Storybook's test plugin sizes the page itself.** Before each story it sets 1200 × 900 unless
  the story's `viewport` global names one of its viewports, so Vitest's `browser.viewport` alone
  does nothing. `.storybook/viewports.mts` names the three test widths, `preview.ts` selects the
  project's, and `vitest.setup.ts` fails a story that didn't render at it.
- **The root `package.json` is not `"type": "module"`.** wp-scripts loads the webpack and
  ESLint configs as CommonJS. `dist/package.json` sets it for the package instead.
- **A `<ul>` or `<ol>` with `list-style: none` carries `role="list"`.** Safari stops reading it
  as a list without the role. `eslint.config.cjs` allows that one redundant role.

## Comments

The block theme's vocabulary. Comments say **why**, not what, and each is tagged:

| Tag         | Means                                                 |
| ----------- | ----------------------------------------------------- |
| `WHY:`      | A decision that has a defensible alternative          |
| `FIX:`      | A bug this line prevents, which has actually occurred |
| `A11Y:`     | An accessibility requirement, with the measurement    |
| `UPSTREAM:` | Behavior imposed by WordPress, a library or a service |
| `SYNC:`     | This value must match another place, named            |
| `SPEC:`     | A value that comes from a design, not from reasoning  |
| `PERF:`     | A measured cost, not a guess                          |
| `CONTEXT:`  | A file- or section-level orientation banner           |

Keep each comment short enough to read at a glance:

- **One or two lines.** A `CONTEXT:` banner may run a few more. Reasoning that needs more space
  belongs in the commit message, or in this doc.
- **One idea per comment.** Give each tag its own line; don't chain several into a paragraph.
- **The current rule, not its history.** No "the old one…", "used to" or the bug's backstory; a
  `FIX:` names the bug in a clause.
- **Nothing the code already says.** Skip what any developer knows about CSS, React or
  WordPress.
- **Plain sentences.** Write for someone reading the file cold.
- **JSDoc says what a value is,** in a few words: `@param value The links.`, not a restatement
  of the type or "Props.".

```css
/* SPEC: UCF icon `menu`, Font Awesome Pro Sharp Solid `bars`.
   WHY a mask: it takes the button's text color. */
```
