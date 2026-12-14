import { expect, test, vi } from 'vitest';
import { hydrate, tick, unmount } from 'svelte';
import { render } from 'vitest-browser-svelte';

import { Markdown } from '../../src/lib/index.js';
import { markdownToPlainText } from '../../src/lib/markdown.js';
import { SOURCE, BODY } from '../fixtures/markdown-hydration-contract.js';
import fixtures from '../fixtures/markdown-profile-cases.json' with { type: 'json' };

test.each(fixtures)('matches fragment and plain projection for $id', async ({ source, html, text }) => {
	await render(Markdown, { source });
	const candidate = document.querySelector('.giu-markdown')!;
	const expected = document.createElement('template');
	expected.innerHTML = html;
	// Ignore Svelte's renderer markers, never emitted elements, attributes or text.
	expect(candidate.innerHTML.replace(/<!--[^]*?-->/g, '')).toBe(expected.innerHTML);
	expect(markdownToPlainText(source)).toBe(text);
});

test('denies obfuscated schemes and validates only package-owned hrefs', async () => {
	const source = [
		'[a](javascript:blocked)', '[b](ja%76ascript%3Ablocked)',
		'[c](java&#x09;script:blocked)', '[d](//example.test)', '[e](%2f%2fexample.test)',
		'[f](%255cexample.test)', '[g](data:text/plain,blocked)',
		'[h][invalid]', '[ok](../guide)', '[fragment](#section)', '[query](?find=term)',
	].join(' ') + '\n\n[invalid]: vbscript:blocked';
	await render(Markdown, { source });
	const active = [...document.querySelectorAll('.giu-markdown a')];
	expect(active.map((link) => link.getAttribute('href'))).toEqual(['../guide', '#section', '?find=term']);
});

test('hydrates SSR semantics without replacing DOM or requesting source resources', async () => {
	const host = document.createElement('div');
	host.innerHTML = BODY;
	document.body.append(host);
	const heading = host.querySelector('h2');
	const anchor = host.querySelector('a');
	const warning = vi.spyOn(console, 'warn');
	const error = vi.spyOn(console, 'error');
	let component: ReturnType<typeof hydrate> | undefined;
	try {
		component = hydrate(Markdown, { target: host, props: { source: SOURCE }, recover: false });
		await tick();
		expect(host.querySelector('h2')).toBe(heading);
		expect(host.querySelector('a')).toBe(anchor);
		expect(anchor?.getAttribute('href')).toBe('#demo');
		expect(host.textContent).toContain('Before alt & section <img');
		expect(host.querySelector('img, script, embed, object, iframe, [src]')).toBeNull();
		expect(performance.getEntriesByType('resource').filter(
			({ name }) => name.includes('markdown-resource.invalid')
		)).toEqual([]);
		expect(warning).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();
	} finally {
		if (component) await unmount(component);
		warning.mockRestore();
		error.mockRestore();
		host.remove();
	}
});

test('places escaped HTML-like blocks outside the following paragraph', async () => {
	const source = '<aside>\nLiteral\n</aside>\n\nNext paragraph.';
	await render(Markdown, { source });
	const candidate = document.querySelector('.giu-markdown')!;
	expect([...candidate.children].map((node) => node.tagName)).toEqual(['DIV', 'P']);
	expect(candidate.firstElementChild?.textContent).toBe('<aside>\nLiteral\n</aside>');
	expect(markdownToPlainText(source)).toBe('<aside>\nLiteral\n</aside>\nNext paragraph.');
});
