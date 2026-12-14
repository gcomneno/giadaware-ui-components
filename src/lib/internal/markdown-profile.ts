import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

const containerTags = {
	paragraph: 'p',
	strong: 'strong',
	emphasis: 'em',
	blockquote: 'blockquote',
	listItem: 'li'
} as const;
const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

type ContainerTag = (typeof containerTags)[keyof typeof containerTags] | (typeof headingTags)[number] | 'div';
export type MarkdownNode =
	| { kind: 'text'; value: string }
	| { kind: 'inlineCode' | 'code'; value: string }
	| { kind: 'container'; tag: ContainerTag; children: MarkdownNode[] }
	| { kind: 'list'; ordered: boolean; start: number | undefined; children: MarkdownNode[] }
	| { kind: 'link'; href: string; children: MarkdownNode[] }
	| { kind: 'break' | 'rule' };

// Examine decoded forms as well as the actual emitted URL. Decode ASCII only:
// percent-encoded Unicode remains legal and never introduces a scheme delimiter.
function inspectableDestination(value: string): boolean {
	if (/[\\\s\u0000-\u001f\u007f-\u009f]/u.test(value) || value.startsWith('//')) return false;
	const scheme = /^([^/?#]*):/u.exec(value);
	if (scheme && !/^(?:https?|mailto)$/iu.test(scheme[1])) return false;
	if (scheme && /^https?$/iu.test(scheme[1]) && !/^https?:\/\/[^/?#]/iu.test(value)) return false;
	if (scheme && /^mailto$/iu.test(scheme[1]) && !/^mailto:[^/?#]/iu.test(value)) return false;
	try {
		const parsed = new URL(value, 'https://giadaware.invalid/');
		return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
	} catch {
		return false;
	}
}

function safeDestination(url: string): string | undefined {
	if (!url || !inspectableDestination(url) || /%(?![\da-f]{2})/iu.test(url)) return;
	let candidate = url;
	// Stop when stable; cap encoded layers rather than accepting an ambiguous URL.
	for (let depth = 0; depth < 8; depth += 1) {
		const decoded = candidate.replace(/%([0-7][\da-f])/giu, (_, octet: string) =>
			String.fromCharCode(Number.parseInt(octet, 16))
		);
		if (decoded === candidate) return url;
		if (!inspectableDestination(decoded)) return;
		// If decoding introduced an explicit scheme, the original is ambiguous.
		const decodedScheme = /^([^/?#]*):/u.exec(decoded)?.[1]?.toLowerCase();
		const originalScheme = /^([^/?#]*):/u.exec(url)?.[1]?.toLowerCase();
		if (decodedScheme !== originalScheme) return;
		candidate = decoded;
	}
}

export function parseMarkdownProfile(source: string): MarkdownNode[] {
	const tree = fromMarkdown(source);
	const definitions = new Map<string, string>();
	// Definitions are global, including when nested; first definition wins.
	function collect(node: Nodes) {
		if (node.type === 'definition' && !definitions.has(node.identifier)) {
			definitions.set(node.identifier, node.url);
		}
		if ('children' in node) node.children.forEach(collect);
	}
	collect(tree);

	function projectBlockChild(child: Nodes): MarkdownNode[] {
		return child.type === 'html'
			? [{ kind: 'container', tag: 'div', children: [{ kind: 'text', value: child.value }] }]
			: project(child);
	}

	function childrenOf(node: Extract<Nodes, { children: unknown }>): MarkdownNode[] {
		const isBlockParent = node.type === 'root' || node.type === 'blockquote' || node.type === 'listItem';
		return node.children.flatMap(isBlockParent ? projectBlockChild : project);
	}

	function listItem(node: Extract<Nodes, { type: 'listItem' }>, loose: boolean): MarkdownNode {
		return {
			kind: 'container',
			tag: 'li',
			children: node.children.flatMap((child) =>
				!loose && child.type === 'paragraph'
					? childrenOf(child)
					: projectBlockChild(child)
			)
		};
	}

	function project(node: Nodes): MarkdownNode[] {
		switch (node.type) {
			case 'text':
			case 'html':
				return [{ kind: 'text', value: node.value }];
			case 'inlineCode':
			case 'code':
				return [{ kind: node.type, value: node.value }];
			case 'image':
			case 'imageReference':
				return [{ kind: 'text', value: node.alt ?? '' }];
			case 'link':
			case 'linkReference': {
				const children = childrenOf(node);
				const href = safeDestination(
					node.type === 'link' ? node.url : (definitions.get(node.identifier) ?? '')
				);
				return href ? [{ kind: 'link', href, children }] : children;
			}
			case 'heading':
				return [{ kind: 'container', tag: headingTags[node.depth - 1], children: childrenOf(node) }];
			case 'list': {
				const ordered = Boolean(node.ordered);
				const loose = Boolean(node.spread || node.children.some((item) => item.spread));
				return [{
					kind: 'list', ordered,
					start: ordered && node.start !== null && node.start !== 1 ? node.start : undefined,
					children: node.children.map((item) => listItem(item, loose))
				}];
			}
			case 'paragraph':
			case 'strong':
			case 'emphasis':
			case 'blockquote':
			case 'listItem':
				return [{ kind: 'container', tag: containerTags[node.type], children: childrenOf(node) }];
			case 'break':
				return [{ kind: 'break' }];
			case 'thematicBreak':
				return [{ kind: 'rule' }];
			case 'definition':
				return [];
			case 'root':
				return childrenOf(node);
			default:
				return []; // No extension node acquires rendering authority.
		}
	}
	return project(tree);
}
