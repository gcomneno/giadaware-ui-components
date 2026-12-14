# Generic Markdown rendering and plain projection

## Status and scope

**Status:** Phase 1 documentation contract supporting Atelier-Kit
[#374](https://github.com/gcomneno/atelier-kit/issues/374). Ownership and safety
constraints and the approved bounded profile below govern later work. Parser
choice, remaining implementation details and public API adoption require
verification. This documentation/fixture foundation introduces no runtime
component, helper, export, dependency, package artifact or consumer migration.

The inspected package exposes its public components through
`giadaware-ui-components` and explicit CSS through
`giadaware-ui-components/styles.css`. No Markdown API or `/markdown` package
export exists in this baseline. Internal visitor and Studio groupings do not
create public subpaths. The historical first two-component trial does not
describe the full current component set.

**Implementation candidate:** the isolated package change adds
`Markdown` at the package root (required `source: string` only) and the
pure `markdownToPlainText` helper at `giadaware-ui-components/markdown`.
The historical foundation and gates below still describe the acceptance
boundary. A candidate is not a consumer adoption or published artifact;
see the [implementation candidate checkpoint](markdown-parser-evaluation.md#implementation-candidate-checkpoint).

## Responsibility and dependency direction

Giada UI owns safe generic Markdown rendering and the corresponding plain-text
projection. Both must follow one bounded syntax and security profile and work
without knowledge of a consumer application.

Consumers own content schemas, format resolution, field eligibility, editing,
validation orchestration, persistence, localization, routes, themes, feeds,
metadata and application integration. In particular, Atelier-Kit owns News
`body_format`, creation defaults, legacy compatibility and Studio. The package
must not import News records, YAML schemas, Atelier Mark rules, SvelteKit,
`$app/*`, consumer contexts, server runtime or deployment code.

This admits a generic format responsibility; it does not extract Atelier-Kit's
`EditorialText`, `MarkedTextField` or `BookReading`. Giada UI does not implement
Atelier Mark or detect which format a consumer intended. The caller passes
Markdown source only after resolving its own field contract.

The consumer-side contract is documented in Atelier-Kit's
[News body contract](https://github.com/gcomneno/atelier-kit/blob/main/docs/architecture/news-markdown-contract.md).
The link identifies the companion document, not a claim that implementation
or documentation has already merged.

## Approved profile and candidate engine

The approved reference is **CommonMark 0.31.2**, with a bounded profile rather
than an unqualified parser-conformance claim. The syntax target includes:

- strong/emphasis, including supported combined/nested emphasis;
- inline code and links;
- paragraphs and explicit line-break behavior;
- headings, ordered/unordered lists and blockquotes;
- fenced/indented code blocks and thematic breaks.

The approved restrictions are:

- No GFM extensions, tables, task lists, footnotes, automatic heading IDs or
  automatic bare-URL linkification.
- HTML-like input remains visible as harmless escaped text; it is not rendered
  as HTML or silently discarded.
- No rendered images or implicit resource requests. Image syntax projects its
  alternative text in both rendered content and plain projection.
- Links admit validated `http`, `https`, `mailto` and relative paths only.
  Protocol-relative and unsafe/obfuscated destinations are rejected.
- Fenced and indented code are supported without syntax highlighting. Fence
  metadata is ignored, including language classes and attribute-like content.
- Source whitespace is preserved before parsing. Rendering and plain projection
  share parser/profile semantics. There is no public diagnostics API initially.

Parser evidence, exact break/projection behavior and URL-policy edge cases remain
acceptance gates in the [parser evaluation](markdown-parser-evaluation.md).
The [fixture corpus](../../tests/fixtures/markdown-profile-cases.json) records only
determined expectations; it is not proof of full conformance or security.

`markdown-it` remains a **candidate**, not an installed or selected dependency.
Later evaluation must verify current primary documentation, maintenance and
security status, license, supported Node/browser toolchains, module/type
exports, dependency and bundle costs, SSR behavior and the ability to enforce
the same profile for rendering and projection. Record the selected version and
options only with evidence. No dependency or lockfile changes belong to this
phase.

## Non-overridable security boundary

The generic implementation must enforce all of the following:

- Raw HTML is not executed. Source text, code and HTML-like input remain
  escaped safe content; code-fence info strings cannot inject attributes.
- Link/resource destinations pass a package-owned safe URL policy. Executable
  schemes such as `javascript:`, `vbscript:` and unsafe `data:` payloads cannot
  become active output. Encodings, entities, whitespace/control characters and
  case variations require denial-path coverage. The approved allowlist above
  cannot be widened by parser defaults. URL normalization/validation order,
  relative-path edge cases, fragment/query-only behavior and rejected-link
  presentation must be documented and tested before implementation acceptance.
- MDX, scripts, event handlers, arbitrary HTML/CSS and executable embeds are
  outside the feature. The API does not admit arbitrary parser plugins or
  consumer callbacks that emit unchecked HTML.
- Presentation hooks may control documented classes/tokens, layout or neutral
  rendering options only within the safe output contract. They cannot enable
  forbidden syntax, override URL validation, disable escaping or substitute
  unsafe raw output. Their final shape remains proposed.
- Rendering and projection make no hidden network requests, collect no data
  and do not consult application storage or global mutable consumer state.

Choosing a well-known parser is not itself evidence that these requirements
are met. Safety belongs to Giada UI and cannot be delegated to consumer CSS or
to a later output check.

## Source and plain projection

Receive and retain the supplied source string without destructive whitespace
normalization. Do not trim indentation, trailing spaces, blank lines or code
content before parsing. Consumers must preserve Markdown source through their
own load/edit/save cycle; Giada UI does not persist or convert it.

Plain projection is a first-class generic operation for Node and browser
consumers. It must derive readable text from the same parsed profile, rather
than regex stripping or scraping DOM/HTML. Specify and test separators between
blocks, list items and line breaks, link labels, code text, entities, Unicode,
disabled constructs and unsafe destinations. Formatting delimiters must not
leak into ordinary readable output or cause words to be accidentally joined.

Projection may normalize spacing for readable summaries without altering the
source. It returns text, not pre-escaped XML/JSON/HTML. Consumers still own
truncation, excerpt selection and escaping for the final output context.

## Proposed public surface

| Surface | Proposal | Required evidence before adoption |
| --- | --- | --- |
| Component | Export a generic Markdown renderer from the existing package root | Typed neutral API, safe output, SSR/hydration/a11y and graph/bundle checks |
| Node helper | Pure `markdownToPlainText(source: string): string` via proposed helper-only `giadaware-ui-components/markdown` | Shared parser/profile, direct Node import, runtime/types resolution, no component/CSS/browser graph |
| Styles | Follow explicit CSS and documented neutral hook conventions | No automatic global theme, external assets or consumer-token dependencies |

All Markdown exports above are **PROPOSED**, not implemented or finalized.
The helper signature above is the proposed API, not an implemented export.
Component name/props, export conditions, internal paths and CSS hooks remain
unresolved. Existing package exports remain the
current public contract. The helper-only subpath would be an explicit,
separately reviewed addition, not permission to expose internal visitor/Studio
barrels. It must support feeds and other Node consumers without loading
Svelte component source, browser APIs, CSS or unrelated UI families.

## Packaging and separate adoption

Follow the current [release/versioning policy](release-versioning-policy.md)
and [consumption rules](../git-dependency-consumption.md). Registry publication
remains blocked by `private: true` and the existing publication guards.

Package implementation and downstream adoption are separate changes. For a
new packed artifact, record its exact source commit, filename/path, checksum,
allowlisted contents and validation evidence. Never overwrite an existing
pinned tarball or reuse its identity for changed bytes. Verify the new artifact
in a clean consumer before a separate downstream dependency/lockfile update;
keep the previous immutable artifact available for rollback. Source-tree
aliases, a workspace, `npm link` or a successful source import are insufficient
packed-artifact evidence.

Atelier-Kit must separately integrate format resolution, validation, editor and
preview, source-preserving writes, public rendering and plain consumers. New
standard News records will explicitly persist `body_format: markdown`;
absence permanently means legacy Atelier Mark, explicit `atelier-mark` stays
legacy, and unknown explicit values are errors. Those are consumer rules,
not package defaults. No inference, conversion or automatic existing-content
migration follows from installing Giada UI. News title/excerpt and BookReading
remain unchanged. Existing Club content requires its own explicit adoption and
verification; package availability alone does not fix the reported page.

## Future verification gates

These requirements are pending work, not completed results:

1. Complete the [parser evaluation](markdown-parser-evaluation.md): verify the
   candidate engine against the approved profile using primary evidence,
   resolve deferred expectations, extend and execute syntax/whitespace/security
   cases, and review the dependency and public API decisions.
2. Verify component semantics, responsive presentation, accessibility,
   deterministic SSR and hydration, including attempted presentation-hook
   bypasses and hostile source/URLs.
3. Verify plain projection parity and direct Node helper imports from the real
   packed artifact, including runtime/types exports and dependency isolation.
4. Extend manifest/entry-graph/packed-consumer checks explicitly for any approved
   export addition, retaining one compatible Svelte runtime and publication
   refusal. Run the package's canonical validation for implementation changes.
5. Produce a distinct immutable artifact, then separately verify downstream
   integration, legacy compatibility and rollback. Consumer adoption evidence
   must identify the exact installed bytes.
