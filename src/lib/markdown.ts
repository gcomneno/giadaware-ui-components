import { parseMarkdownProfile, type MarkdownNode } from './internal/markdown-profile.js';

function project(node: MarkdownNode): string {
	switch (node.kind) {
		case 'text':
		case 'inlineCode':
			return node.value;
		case 'code':
			return node.value + '\n';
		case 'break':
		case 'rule':
			return '\n';
		case 'link':
			return node.children.map(project).join('');
		case 'list':
			return node.children.map(project).join('');
		case 'container': {
			const content = node.children.reduce((text, child) => {
				const boundary = node.tag === 'li' && child.kind === 'list' && text && !text.endsWith('\n')
					? '\n'
					: '';
				return text + boundary + project(child);
			}, '');
			return node.tag === 'em' || node.tag === 'strong'
				? content
				: (content.endsWith('\n') ? content : content + '\n');
		}
	}
}

/** Convert the bounded Markdown profile into unescaped, readable plain text. */
export function markdownToPlainText(source: string): string {
	const nodes = parseMarkdownProfile(source);
	const text = nodes.map(project).join('');
	// Remove only a synthesized final block boundary, not source whitespace.
	const last = nodes.at(-1);
	return last && (last.kind === 'container' || last.kind === 'list' || last.kind === 'rule' || last.kind === 'code')
		? text.slice(0, -1)
		: text;
}
