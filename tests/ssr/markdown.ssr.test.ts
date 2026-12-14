import { render } from 'svelte/server';
import { expect, test } from 'vitest';

import { Markdown } from '../../src/lib/index.js';
import { markdownToPlainText } from '../../src/lib/markdown.js';
import fixtures from '../fixtures/markdown-profile-cases.json' with { type: 'json' };

test.each(fixtures)('projects $id in Node and renders deterministic SSR', ({ source, text }) => {
	expect(markdownToPlainText(source)).toBe(text);
	const first = render(Markdown, { props: { source } });
	expect(render(Markdown, { props: { source } })).toEqual(first);
	expect(first.head).toBe('');
	expect(first.body).toContain('class="giu-markdown"');
});

test('indented/fenced code and nested lists retain visible boundaries', () => {
	const source = '    line  \n\n```ignored={false}\n  more\n```\n\n- One\n  - Two\n- Three';
	expect(markdownToPlainText(source)).toBe('line  \n  more\nOne\nTwo\nThree');
	expect(render(Markdown, { props: { source } }).body).not.toContain('ignored');
});

test('produces the same verified SSR markup consumed by hydration', async () => {
	const { SOURCE, BODY } = await import('../fixtures/markdown-hydration-contract.js');
	expect(render(Markdown, { props: { source: SOURCE } }).body).toBe(BODY);
});

test('keeps multiline HTML-like blocks literal and separates the next paragraph', () => {
	const source = '<aside>\nLiteral\n</aside>\n\nNext paragraph.';
	expect(markdownToPlainText(source)).toBe('<aside>\nLiteral\n</aside>\nNext paragraph.');
	const { body } = render(Markdown, { props: { source } });
	expect(body).toContain('&lt;aside>');
	expect(body).not.toContain('<aside>');
});
