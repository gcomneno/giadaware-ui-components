# Markdown parser evaluation

## Status and decision boundary

This is an evaluation plan for Atelier-Kit #374, governed by the
[Markdown contract](markdown-contract.md). The approved target is a bounded
CommonMark 0.31.2 profile. No engine, package version or dependency is selected.
There is no runtime implementation or fixture runner in this change.

The matrix below lists candidates to investigate, not verified capabilities or
a ranking. Maintenance, vulnerability status, conformance, package exports and
costs are unverified. No external sources were retrieved for this foundation.

## Candidate evaluation matrix

| Candidate | Syntax and shared projection evidence needed | Profile enforcement evidence needed | Compatibility and cost evidence needed | Decision |
| --- | --- | --- | --- | --- |
| `markdown-it` | Compare documented rules and token stream with CommonMark 0.31.2 examples and the corpus; prove HTML rendering and text projection use the same parse semantics | Demonstrate visible escaped HTML, image-alt substitution, URL validation, disabled extensions/linkification and ignored fence metadata without unsafe plugin hooks | Verify exact release, license, Node/browser support, runtime/types exports, dependency graph and measured bundle size | Candidate; not selected |
| `commonmark` / `commonmark.js` | Compare documented reference baseline and AST with CommonMark 0.31.2 examples; demonstrate both output traversals | Demonstrate that raw HTML nodes remain visible text and image/link/code handling can enforce every profile restriction | Verify exact npm/repository identity, release, license, runtime/types exports, Node/browser behavior and measured costs | Alternative to investigate; not selected |
| `micromark` with an explicitly identified tree/projection companion, if needed | Identify the complete parse/projection pipeline; prove equivalent semantics without regex stripping or HTML scraping | Demonstrate the same restrictions across the complete pipeline, including any default extensions and output handlers | Identify every required package and verify licenses, releases, module/types conditions, Node/browser compatibility and aggregate costs | Alternative to investigate; pipeline unresolved |

No candidate passes merely by disabling an option called `html`, `linkify` or
`image`: resulting output, shared projection and denial paths require tests.
Avoid a separate handwritten parser to reconcile divergent outputs.

## Required primary-source evidence

Collect evidence during a separately authorized evaluation. For each claim,
record the exact upstream URL, retrieval date, release/tag or commit, relevant
section/source path, configuration and reproducible local result. Distinguish
upstream statements from behavior observed in Giada UI. Start with:

- [CommonMark 0.31.2 specification](https://spec.commonmark.org/0.31.2/): use
  normative rules and numbered examples for emphasis, blocks, code, entities,
  links, images, autolinks and HTML. Record intentional profile deviations;
  passing this small corpus cannot establish general CommonMark conformance.
- Candidate-owned repositories and documentation:
  [markdown-it](https://github.com/markdown-it/markdown-it),
  [commonmark.js](https://github.com/commonmark/commonmark.js) and
  [micromark](https://github.com/micromark/micromark). Inspect tagged source,
  configuration defaults, token/AST interfaces, renderer extension points,
  escaping and URL-handling code, tests and licenses. These links are research
  starting points, not claims about their current contents.
- Exact candidate release manifests, distributed files, lockfile/transitive
  dependency evidence and upstream release history for module/type exports,
  toolchain compatibility, dependency cost and release activity. Evaluate
  maintenance from dated evidence rather than reputation or download counts.
- Upstream security policies, repository advisories and relevant primary
  advisory records, with affected/fixed ranges and transitive applicability.
  Record the scope and date of the review; an empty advisory result does not
  prove absence of vulnerabilities.
- [WHATWG URL standard](https://url.spec.whatwg.org/) and the relevant scheme
  specifications, including [mailto](https://www.rfc-editor.org/rfc/rfc6068),
  for URL interpretation. Test browser interpretation against the package-owned
  policy; parser defaults alone are insufficient evidence.

Do not fill in versions, conformance, maintenance or security conclusions
until this evidence is available. No network access or package installation
is needed to review the present documents and JSON.

## Security and compatibility acceptance criteria

All criteria below are future gates, not checks completed by this foundation.

1. Use the approved CommonMark 0.31.2 reference with documented deviations.
   Disable GFM and other extensions, bare-URL linkification, automatic heading
   IDs and highlighting. Cover explicit autolinks separately from bare URLs.
2. Keep HTML-like input visible and escaped, including block/inline tags,
   comments, scripts and event attributes. No raw HTML, MDX, executable embeds,
   user plugins or unchecked rendering callbacks may bypass the boundary.
3. Produce no images, embeds, resource-loading attributes or implicit requests.
   Image syntax yields alternative text in both outputs; cover reference images,
   nested formatting, empty alternatives and hostile destinations. Browser
   tests must observe no resource requests while rendering and hydrating.
4. Validate every link form against the `http`, `https`, `mailto` and relative
   path allowlist. Reject protocol-relative URLs and unsafe/obfuscated forms.
   Cover `javascript:`, `vbscript:`, `data:`, mixed case, entity/percent encoding,
   whitespace/control characters, backslashes and browser URL reinterpretation.
   Prove that decoding/normalization cannot turn an accepted value into an
   unsafe emitted destination. Apply the same decision to rendering and text
   projection, including references and explicit autolinks.
5. Preserve the supplied source before parsing: indentation, blank lines,
   trailing spaces and code content must reach the parser intact. Support fenced
   and indented code without highlighting; ignore all fence metadata and never
   turn it into classes or attributes.
6. Derive rendering and plain projection from the same configured parse/profile.
   Verify labels, entities, Unicode and code text without losing or joining
   words. The proposed `markdownToPlainText(source: string): string` must be
   pure, deterministic and directly usable in Node without DOM/browser globals,
   Svelte component loading, CSS, network, storage or mutable consumer state.
   Return plain text, not HTML/XML/JSON escaping. No public diagnostics API is
   admitted initially.
7. Verify the repository's declared Node and Svelte toolchains against the exact
   candidate release. Cover browser parity, deterministic SSR, hydration,
   heading/list/link semantics, keyboard accessibility and presentation-hook
   bypass attempts. Measure dependencies and built bundles from the intended
   imports rather than estimating from package reputation.
8. Before implementation acceptance, verify proposed runtime/type exports and
   helper isolation from a real packed consumer, then run the canonical package
   validation and publication-block checks. Consumer integration and immutable
   artifact/adoption evidence remain separate work under the contract.

## Fixture scope and interpretation

[markdown-profile-cases.json](../../tests/fixtures/markdown-profile-cases.json)
is a small array of cases, each containing exactly `id`, `source`, `html` and
`text` strings. IDs are unique. Feed `source` unchanged to both future operations.
The cases deliberately use single text-bearing blocks or single-item lists to
avoid choosing unresolved block separators. Inline code supplies the initial
code case; fenced/indented code expectations are deferred below.

`html` describes an expected semantic HTML fragment, not a parser's byte-for-byte
serialization or a component wrapper. A future harness must compare elements,
attributes and decoded text, tolerating equivalent entity spellings, attribute
ordering and serializer-only whitespace between block elements or outside the
fragment. Never normalize text within inline content or code, discard unexpected
elements/attributes, or ignore an active destination. This does not prescribe
public serialization, classes or wrapper markup. `text` is the exact unescaped
projection for these simple cases, with no surrounding block separator.

Unsafe destinations appear in HTML-like text and image alternatives, where the
visible fallback is determined. They do not settle rejected-link presentation
or prove URL validation. The corpus is input data for future tests, not an
executed conformance/security suite. Expand it only when the expected behavior
is approved; do not encode one candidate's defaults as the contract.

## Unresolved implementation decisions and deferred cases

| Decision still needed | Cases to evaluate before adding exact expectations |
| --- | --- |
| Engine, exact release, configuration and internal token/AST ownership | CommonMark reference examples, disabled syntax and rendering/projection parity for each candidate |
| Plain-text separators and terminal-newline policy | Multiple paragraphs, headings followed by text, multiple/nested/loose list items, blockquotes and thematic breaks; prevent accidental word joining |
| Soft/hard break projection and parser line-ending handling | Soft newline, two trailing spaces, backslash break, CRLF/CR and tabs; preserve source before parser processing |
| Code-block projection boundaries and whitespace | Fenced and indented code with blank lines, leading/trailing spaces and final newline; fence language/attribute-like metadata must have no rendering effect |
| Rejected-link visible fallback | Inline/reference/autolink `javascript:`, `vbscript:`, `data:` and `//host/path`; decide literal syntax versus label-only output without allowing active unsafe links |
| URL validation/normalization algorithm and edge categories | Entity/percent-obfuscated schemes, embedded controls, leading whitespace, backslashes, encoded network paths, fragment-only/query-only/empty destinations and malformed URLs |
| Rich image-alternative handling | Formatting/code/entities, nested images or links, empty alt, reference images and invalid destinations; retain alt text without emitting resource requests |
| HTML-like block parsing boundaries | Multiline HTML, comments, script/style blocks and Markdown inside tags; visible escaped source must never become executable markup |
| Component API, heading integration, hooks and package shape | Root renderer name/props, heading hierarchy in consumer pages, explicit CSS, proposed helper subpath/runtime/types isolation |
| Resource limits and failure behavior | Deep nesting, very long input, pathological delimiters and invalid runtime inputs; define bounded behavior without adding a public diagnostics API |

Resolution requires reviewed expectations plus candidate evidence, not an
assumption based on whichever parser is tried first. The approved ownership and
security boundaries remain mandatory while these choices are open.

## Implementation candidate checkpoint

The isolated package candidate uses `mdast-util-from-markdown@2.1.0`
(MIT, distributed with its license) and the resolved micromark dependency in
the lockfile. Upstream implementation and package export evidence:
[mdast source](https://github.com/syntax-tree/mdast-util-from-markdown/tree/2.1.0)
and [npm package manifest](https://registry.npmjs.org/mdast-util-from-markdown/2.1.0).
No syntax extensions are passed to the parser. The package-owned
`internal/markdown-profile` maps its tree to fixed semantic nodes. No raw HTML
insertion or user-provided snippets, attributes, plugins or render hooks are
available. The helper does not import Svelte or any consumer modules.

Candidate policies: soft line endings retain a newline; hard breaks render
a break and project one newline. Block and list-item transitions delimit
readable text; only the final synthesized boundary is removed. Code content
whitespace is retained, no metadata is output; rejected links use their label
only; references are resolved from the first definition. Image output is
alternative text only. Link destinations permit fragments and queries as
relative references, but reject empty destinations, whitespace and control
characters, backslashes, network-path references, malformed percent escapes,
non-allowlisted schemes, and ambiguous percent-decoded delimiters/schemes.
Named/numeric entities are interpreted by the parser before these checks.
Validation examines the emitted candidate and successively percent-decoded
ASCII forms for up to eight layers; exceeding that bound fails closed. This
conservative policy also rejects some legal encoded whitespace paths rather
than allowing encoded control or whitespace bypasses.

The focused package checks do not claim independent CommonMark conformance,
security across all malformed or resource-heavy inputs, or verification on all
supported Node versions. The release/adoption gates remain separate. No
Atelier-Kit or Club records, dependencies or site files are changed by this
candidate.
