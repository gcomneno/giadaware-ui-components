import { createHash } from 'node:crypto';
import {
	access,
	appendFile,
	mkdir,
	mkdtemp,
	readFile,
	rm,
	writeFile
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const temporaryRoot = await mkdtemp(join(tmpdir(), 'giu-pack-'));
const packDirectory = join(temporaryRoot, 'pack');
const consumerDirectory = join(temporaryRoot, 'consumer');

function run(command, args, cwd, inherit = false) {
	const result = spawnSync(command, args, {
		cwd,
		encoding: 'utf8',
		// npm pack's file manifest can exceed spawnSync's default 1 MiB buffer.
		maxBuffer: 10 * 1024 * 1024,
		stdio: inherit ? 'inherit' : 'pipe',
		env: {
			...process.env,
			npm_config_cache: join(temporaryRoot, 'npm-cache')
		}
	});

	if (result.status !== 0) {
		if (!inherit) {
			if (result.stdout) {
				process.stderr.write(result.stdout);
			}

			if (result.stderr) {
				process.stderr.write(result.stderr);
			}
		}

		throw new Error(`${command} ${args.join(' ')} failed`);
	}

	return result;
}

try {
	await mkdir(packDirectory, { recursive: true });
	await mkdir(consumerDirectory, { recursive: true });

	const packed = run(
		'npm',
		[
			'pack',
			'--json',
			'--ignore-scripts',
			'--pack-destination',
			packDirectory
		],
		root
	);

	// npm 10 may print the local prepare lifecycle before its JSON payload even
	// with --ignore-scripts. The JSON array starts on its own line.
	const packedOutput = packed.stdout.includes('[\n')
		? packed.stdout
		: packed.stderr;
	const jsonStart = packedOutput.indexOf('[\n');
	const jsonPayload = jsonStart === -1
		? packedOutput
		: packedOutput.slice(jsonStart);
	let metadata;

	try {
		metadata = JSON.parse(jsonPayload);
	} catch (error) {
		throw new Error(
			`npm pack returned invalid JSON (stdout ${packed.stdout.length}, stderr ${packed.stderr.length}): ${error.message}`
		);
	}

	if (!Array.isArray(metadata) || metadata.length !== 1) {
		throw new Error('npm pack returned unexpected metadata');
	}

	const artifact = metadata[0];
	const paths = artifact.files
		.map((file) => file.path)
		.sort();

	const expectedPaths = [
		'CHANGELOG.md',
		'LICENSE',
		'README.it.md',
		'README.md',
		'THIRD_PARTY_NOTICES.md',
		'dist/FormStatus.svelte',
		'dist/FormStatus.svelte.d.ts',
		'dist/Markdown.svelte',
		'dist/Markdown.svelte.d.ts',
		'dist/SocialIcon.svelte',
		'dist/SocialIcon.svelte.d.ts',
		'dist/SocialLink.svelte',
		'dist/SocialLink.svelte.d.ts',
		'dist/StatusNotice.svelte',
		'dist/StatusNotice.svelte.d.ts',
		'dist/form-status.d.ts',
		'dist/form-status.js',
		'dist/index.d.ts',
		'dist/index.js',
		'dist/internal/FormStatusPresentation.svelte',
		'dist/internal/FormStatusPresentation.svelte.d.ts',
		'dist/internal/form-status.d.ts',
		'dist/internal/form-status.js',
		'dist/internal/markdown-profile.d.ts',
		'dist/internal/markdown-profile.js',
		'dist/markdown.d.ts',
		'dist/markdown.js',
		'dist/social-icon-paths.d.ts',
		'dist/social-icon-paths.js',
		'dist/social-icon-runtime.d.ts',
		'dist/social-icon-runtime.js',
		'dist/social-icon.d.ts',
		'dist/social-icon.js',
		'dist/social-icons/facebook.d.ts',
		'dist/social-icons/facebook.js',
		'dist/social-icons/github-sponsors.d.ts',
		'dist/social-icons/github-sponsors.js',
		'dist/social-icons/github.d.ts',
		'dist/social-icons/github.js',
		'dist/social-icons/instagram.d.ts',
		'dist/social-icons/instagram.js',
		'dist/social-icons/x.d.ts',
		'dist/social-icons/x.js',
		'dist/social-link.d.ts',
		'dist/social-link.js',
		'dist/status-notice.d.ts',
		'dist/status-notice.js',
		'dist/studio/Accordion.svelte',
		'dist/studio/Accordion.svelte.d.ts',
		'dist/studio/AccordionItem.svelte',
		'dist/studio/AccordionItem.svelte.d.ts',
		'dist/studio/AsyncOperationPanel.svelte',
		'dist/studio/AsyncOperationPanel.svelte.d.ts',
		'dist/studio/Button.svelte',
		'dist/studio/Button.svelte.d.ts',
		'dist/studio/Checkbox.svelte',
		'dist/studio/Checkbox.svelte.d.ts',
		'dist/studio/Combobox.svelte',
		'dist/studio/Combobox.svelte.d.ts',
		'dist/studio/Dialog.svelte',
		'dist/studio/Dialog.svelte.d.ts',
		'dist/studio/Disclosure.svelte',
		'dist/studio/Disclosure.svelte.d.ts',
		'dist/studio/EditableList.svelte',
		'dist/studio/EditableList.svelte.d.ts',
		'dist/studio/EditableListRow.svelte',
		'dist/studio/EditableListRow.svelte.d.ts',
		'dist/studio/FieldDescription.svelte',
		'dist/studio/FieldDescription.svelte.d.ts',
		'dist/studio/FieldError.svelte',
		'dist/studio/FieldError.svelte.d.ts',
		'dist/studio/FieldLabel.svelte',
		'dist/studio/FieldLabel.svelte.d.ts',
		'dist/studio/FormActions.svelte',
		'dist/studio/FormActions.svelte.d.ts',
		'dist/studio/IconButton.svelte',
		'dist/studio/IconButton.svelte.d.ts',
		'dist/studio/ImageAttachmentControl.svelte',
		'dist/studio/ImageAttachmentControl.svelte.d.ts',
		'dist/studio/ImageFocalPointControl.svelte',
		'dist/studio/ImageFocalPointControl.svelte.d.ts',
		'dist/studio/MenuButton.svelte',
		'dist/studio/MenuButton.svelte.d.ts',
		'dist/studio/MenuItem.svelte',
		'dist/studio/MenuItem.svelte.d.ts',
		'dist/studio/MenuSeparator.svelte',
		'dist/studio/MenuSeparator.svelte.d.ts',
		'dist/studio/NavList.svelte',
		'dist/studio/NavList.svelte.d.ts',
		'dist/studio/PageIntro.svelte',
		'dist/studio/PageIntro.svelte.d.ts',
		'dist/studio/Pagination.svelte',
		'dist/studio/Pagination.svelte.d.ts',
		'dist/studio/Panel.svelte',
		'dist/studio/Panel.svelte.d.ts',
		'dist/studio/Radio.svelte',
		'dist/studio/Radio.svelte.d.ts',
		'dist/studio/ReorderActions.svelte',
		'dist/studio/ReorderActions.svelte.d.ts',
		'dist/studio/ReorderAnnouncement.svelte',
		'dist/studio/ReorderAnnouncement.svelte.d.ts',
		'dist/studio/Select.svelte',
		'dist/studio/Select.svelte.d.ts',
		'dist/studio/Surface.svelte',
		'dist/studio/Surface.svelte.d.ts',
		'dist/studio/Tab.svelte',
		'dist/studio/Tab.svelte.d.ts',
		'dist/studio/TabList.svelte',
		'dist/studio/TabList.svelte.d.ts',
		'dist/studio/TabPanel.svelte',
		'dist/studio/TabPanel.svelte.d.ts',
		'dist/studio/Table.svelte',
		'dist/studio/Table.svelte.d.ts',
		'dist/studio/TableBody.svelte',
		'dist/studio/TableBody.svelte.d.ts',
		'dist/studio/TableCaption.svelte',
		'dist/studio/TableCaption.svelte.d.ts',
		'dist/studio/TableCell.svelte',
		'dist/studio/TableCell.svelte.d.ts',
		'dist/studio/TableHead.svelte',
		'dist/studio/TableHead.svelte.d.ts',
		'dist/studio/TableHeaderCell.svelte',
		'dist/studio/TableHeaderCell.svelte.d.ts',
		'dist/studio/TableRow.svelte',
		'dist/studio/TableRow.svelte.d.ts',
		'dist/studio/Tabs.svelte',
		'dist/studio/Tabs.svelte.d.ts',
		'dist/studio/TextInput.svelte',
		'dist/studio/TextInput.svelte.d.ts',
		'dist/studio/Textarea.svelte',
		'dist/studio/Textarea.svelte.d.ts',
		'dist/studio/Tooltip.svelte',
		'dist/studio/Tooltip.svelte.d.ts',
		'dist/studio/accordion-internal.d.ts',
		'dist/studio/accordion-internal.js',
		'dist/studio/accordion.d.ts',
		'dist/studio/accordion.js',
		'dist/studio/async-operation-panel.d.ts',
		'dist/studio/async-operation-panel.js',
		'dist/studio/button.d.ts',
		'dist/studio/button.js',
		'dist/studio/checkbox.d.ts',
		'dist/studio/checkbox.js',
		'dist/studio/combobox.d.ts',
		'dist/studio/combobox.js',
		'dist/studio/dialog.d.ts',
		'dist/studio/dialog.js',
		'dist/studio/disclosure.d.ts',
		'dist/studio/disclosure.js',
		'dist/studio/editable-list-row.d.ts',
		'dist/studio/editable-list-row.js',
		'dist/studio/editable-list.d.ts',
		'dist/studio/editable-list.js',
		'dist/studio/field-description.d.ts',
		'dist/studio/field-description.js',
		'dist/studio/field-error.d.ts',
		'dist/studio/field-error.js',
		'dist/studio/field-label.d.ts',
		'dist/studio/field-label.js',
		'dist/studio/form-actions.d.ts',
		'dist/studio/form-actions.js',
		'dist/studio/icon-button.d.ts',
		'dist/studio/icon-button.js',
		'dist/studio/image-attachment-control.d.ts',
		'dist/studio/image-attachment-control.js',
		'dist/studio/image-focal-point-control.d.ts',
		'dist/studio/image-focal-point-control.js',
		'dist/studio/index.d.ts',
		'dist/studio/index.js',
		'dist/studio/menu-button-internal.d.ts',
		'dist/studio/menu-button-internal.js',
		'dist/studio/menu-button.d.ts',
		'dist/studio/menu-button.js',
		'dist/studio/nav-list.d.ts',
		'dist/studio/nav-list.js',
		'dist/studio/page-intro.d.ts',
		'dist/studio/page-intro.js',
		'dist/studio/pagination.d.ts',
		'dist/studio/pagination.js',
		'dist/studio/panel.d.ts',
		'dist/studio/panel.js',
		'dist/studio/radio.d.ts',
		'dist/studio/radio.js',
		'dist/studio/reorder-actions.d.ts',
		'dist/studio/reorder-actions.js',
		'dist/studio/reorder-announcement.d.ts',
		'dist/studio/reorder-announcement.js',
		'dist/studio/select.d.ts',
		'dist/studio/select.js',
		'dist/studio/styles.css',
		'dist/studio/surface.d.ts',
		'dist/studio/surface.js',
		'dist/studio/table.d.ts',
		'dist/studio/table.js',
		'dist/studio/tabs-internal.d.ts',
		'dist/studio/tabs-internal.js',
		'dist/studio/tabs.d.ts',
		'dist/studio/tabs.js',
		'dist/studio/text-input.d.ts',
		'dist/studio/text-input.js',
		'dist/studio/textarea.d.ts',
		'dist/studio/textarea.js',
		'dist/studio/tooltip.d.ts',
		'dist/studio/tooltip.js',
		'dist/styles.css',
		'dist/visitor/ImageLightbox.svelte',
		'dist/visitor/ImageLightbox.svelte.d.ts',
		'dist/visitor/RelationshipGraph.svelte',
		'dist/visitor/RelationshipGraph.svelte.d.ts',
		'dist/visitor/image-lightbox.d.ts',
		'dist/visitor/image-lightbox.js',
		'dist/visitor/index.d.ts',
		'dist/visitor/index.js',
		'dist/visitor/relationship-graph.d.ts',
		'dist/visitor/relationship-graph.js',
		'dist/visitor/styles.css',
		'package.json',
	];

	if (JSON.stringify(paths) !== JSON.stringify(expectedPaths)) {
		console.error('Packed-file allowlist mismatch.');
		console.error('Expected:');
		console.error(expectedPaths.join('\n'));
		console.error('Actual:');
		console.error(paths.join('\n'));
		process.exit(1);
	}

	const tarball = join(packDirectory, artifact.filename);
	const sha256 = createHash('sha256')
		.update(await readFile(tarball))
		.digest('hex');

	const rootManifest = JSON.parse(
		await readFile(join(root, 'package.json'), 'utf8')
	);

	await writeFile(
		join(consumerDirectory, 'package.json'),
		JSON.stringify(
			{
				private: true,
				type: 'module',
				dependencies: {
					'giadaware-ui-components': `file:${tarball}`,
					svelte: rootManifest.devDependencies.svelte
				},
				devDependencies: {
					'@sveltejs/vite-plugin-svelte':
						rootManifest.devDependencies[
							'@sveltejs/vite-plugin-svelte'
						],
					vite: rootManifest.devDependencies.vite
				}
			},
			null,
			2
		) + '\n'
	);

	await writeFile(
		join(consumerDirectory, 'EditableListConsumer.svelte'),
		[
			'<script lang="ts">',
			"\timport { EditableList, EditableListRow, ReorderActions, ReorderAnnouncement } from 'giadaware-ui-components';",
			"\tconst packedCandidate = { sourceId: 'packed-hero', targetId: 'packed-detail', position: 'before' } as const;",
			'</script>',
			'',
			'{#snippet empty()}<p>No images yet.</p>{/snippet}',
			'{#snippet fields()}<label>Hero image <input name="hero" /></label>{/snippet}',
			'{#snippet detailFields()}<label>Detail image <input name="detail" /></label>{/snippet}',
			'{#snippet actions()}',
			'\t<ReorderActions',
			'\t\tmoveUpLabel="Move hero image up"',
			'\t\tmoveDownLabel="Move hero image down"',
			'\t\tcanMoveUp={false}',
			'\t\tpositionContext={{',
			"\t\t\tid: 'packed-hero-reorder-context',",
			"\t\t\ttext: 'Hero image, position 1 of 2'",
			'\t\t}}',
			'\t\tonMoveUp={() => {}}',
			'\t\tonMoveDown={() => {}}',
			'\t/>',
			'{/snippet}',
			'',
			'<EditableList legend="Gallery" isEmpty={false} {empty}>',
			'\t<EditableListRow',
			'\t\tposition={1}',
			'\t\t{fields}',
			'\t\t{actions}',
			'\t\tdrag={{',
			"\t\t\tid: 'packed-hero',",
			"\t\t\tlabel: 'Drag packed hero image',",
			'\t\t\tcandidate: packedCandidate,',
			'\t\t\tonDrop: () => {}',
			'\t\t}}',
			'\t/>',
			'\t<EditableListRow',
			'\t\tposition={2}',
			'\t\tfields={detailFields}',
			'\t\tdrag={{',
			"\t\t\tid: 'packed-detail',",
			"\t\t\tlabel: 'Drag packed detail image',",
			'\t\t\tcandidate: packedCandidate,',
			'\t\t\tonDrop: () => {}',
			'\t\t}}',
			'\t/>',
			'</EditableList>',
			'<ReorderAnnouncement message="Packed move" eventKey={1} />',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'index.mjs'),
		[
			"import { createRawSnippet } from 'svelte';",
			"import { render } from 'svelte/server';",
			"import EditableListConsumer from './EditableListConsumer.svelte';",
			"const root = await import('giadaware-ui-components');",
			'',
			"if (typeof root.FormStatus !== 'function') {",
			"\tthrow new Error('FormStatus runtime export is missing.');",
			'}',
			'',
			"if (typeof root.StatusNotice !== 'function') {",
			"\tthrow new Error('StatusNotice runtime export is missing.');",
			'}',
			'',
			"if (typeof root.SocialIcon !== 'function') {",
			"\tthrow new Error('SocialIcon runtime export is missing.');",
			'}',
			'',
			"if (typeof root.SocialLink !== 'function') {",
			"\tthrow new Error('SocialLink runtime export is missing.');",
			'}',
			'',
			"const expectedIds = ['instagram', 'facebook', 'x', 'github', 'github-sponsors'];",
			'',
			"if (JSON.stringify(root.SOCIAL_ICON_IDS) !== JSON.stringify(expectedIds)) {",
			"\tthrow new Error('SOCIAL_ICON_IDS runtime export is incorrect.');",
			'}',
			'',
			"const packedSocialLabel = createRawSnippet(() => ({ render: () => '<span>Packed GitHub profile</span>' }));",
			"const packedIconOnlySocialLink = render(root.SocialLink, { props: { id: 'instagram', href: '/instagram', label: 'Packed Instagram profile' } }).body;",
			"const packedLabelledSocialLink = render(root.SocialLink, { props: { id: 'github', href: '/github', children: packedSocialLabel, target: '_blank', rel: 'me noreferrer' } }).body;",
			"const packedStatusNoticeBody = createRawSnippet(() => ({ render: () => '<p>Packed body</p>' }));",
			"const packedStatusNoticeActions = createRawSnippet(() => ({ render: () => '<button type=\"button\">Packed action</button>' }));",
			"const packedStatusNotice = render(root.StatusNotice, { props: { title: 'Packed notice', children: packedStatusNoticeBody, actions: packedStatusNoticeActions, tone: 'success', announcement: 'polite', onDismiss: () => {}, closeLabel: 'Dismiss packed notice' } }).body;",
			'',
			"if (!packedIconOnlySocialLink.includes('<a') || !packedIconOnlySocialLink.includes('aria-label=\"Packed Instagram profile\"') || !packedIconOnlySocialLink.includes('aria-hidden=\"true\"')) {",
			"\tthrow new Error('SocialLink icon-only packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (!packedLabelledSocialLink.includes('<a') || !packedLabelledSocialLink.includes('Packed GitHub profile') || packedLabelledSocialLink.includes('aria-label=') || !packedLabelledSocialLink.includes('target=\"_blank\"') || !packedLabelledSocialLink.includes('rel=\"me noreferrer\"')) {",
			"\tthrow new Error('SocialLink visible-label packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (!packedStatusNotice.includes('Packed notice') || !packedStatusNotice.includes('Packed body') || !packedStatusNotice.includes('Packed action') || !packedStatusNotice.includes('data-giu-tone=\"success\"') || !packedStatusNotice.includes('role=\"status\"') || !packedStatusNotice.includes('aria-live=\"polite\"') || !packedStatusNotice.includes('aria-atomic=\"true\"') || !packedStatusNotice.includes('Dismiss packed notice') || (packedStatusNotice.match(/aria-live=/g) ?? []).length !== 1) {",
			"\tthrow new Error('StatusNotice packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"const expectedRootKeys = ['Accordion', 'AccordionItem', 'AsyncOperationPanel', 'Button', 'Checkbox', 'Combobox', 'Dialog', 'Disclosure', 'EditableList', 'EditableListRow', 'FieldDescription', 'FieldError', 'FieldLabel', 'FormActions', 'FormStatus', 'IconButton', 'ImageAttachmentControl', 'ImageFocalPointControl', 'ImageLightbox', 'Markdown', 'MenuButton', 'MenuItem', 'MenuSeparator', 'NavList', 'PageIntro', 'Pagination', 'Panel', 'Radio', 'RelationshipGraph', 'ReorderActions', 'ReorderAnnouncement', 'SOCIAL_ICON_IDS', 'Select', 'SocialIcon', 'SocialLink', 'StatusNotice', 'Surface', 'Tab', 'TabList', 'TabPanel', 'Table', 'TableBody', 'TableCaption', 'TableCell', 'TableHead', 'TableHeaderCell', 'TableRow', 'Tabs', 'TextInput', 'Textarea', 'Tooltip'].sort();",
			'',
			'if (JSON.stringify(Object.keys(root).sort()) !== JSON.stringify(expectedRootKeys)) {',
			"\tthrow new Error('Root runtime exports are incorrect.');",
			'}',
			'',
			'',
			"const packedChildren = createRawSnippet(() => ({ render: () => '<span>Packed child</span>' }));",
			"const packedSummary = createRawSnippet(() => ({ render: () => '<span>Packed summary</span>' }));",
			"const packedOption = createRawSnippet(() => ({ render: () => '<option value=\"alpha\">Alpha</option>' }));",
			"const packedTrigger = createRawSnippet(() => ({ render: () => '<button type=\"button\">Packed trigger</button>' }));",
			'',
			"const packedMarkdown = render(root.Markdown, { props: { source: '## Packed Markdown ![shown](/ignored.png)' } }).body;",
			"if (!packedMarkdown.includes('<h2>') || !packedMarkdown.includes('Packed Markdown') || !packedMarkdown.includes('shown') || packedMarkdown.includes('<img') || packedMarkdown.includes('/ignored.png')) {",
			"	throw new Error('Markdown packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			'const expansionMarkup = [',
			"\trender(root.TextInput, { props: { value: 'Packed input' } }).body,",
			"\trender(root.Textarea, { props: { value: 'Packed textarea' } }).body,",
			"\trender(root.Select, { props: { value: 'alpha', children: packedOption } }).body,",
			"\trender(root.Disclosure, { props: { summary: packedSummary, children: packedChildren } }).body,",
			"\trender(root.Dialog, { props: { open: false, onopenchange: () => {}, children: packedChildren, 'aria-label': 'Packed dialog' } }).body,",
			"\trender(root.Accordion, { props: { children: packedChildren } }).body,",
			"\trender(root.Pagination, { props: { page: 1, pageCount: 2, onpagechange: () => {}, labels: { navigation: 'Packed pages', previous: 'Previous', next: 'Next', page: (page) => `Page ${page}` } } }).body,",
			"\trender(root.Combobox, { props: { query: '', value: null, options: [{ value: 'alpha', label: 'Alpha' }], onquerychange: () => {}, onvaluechange: () => {}, 'aria-label': 'Packed combobox' } }).body,",
			"\trender(root.NavList, { props: { items: [{ href: '/packed', label: 'Packed navigation', current: 'page' }], 'aria-label': 'Packed navigation' } }).body,",
			"\trender(root.Table, { props: { children: packedChildren, 'aria-label': 'Packed table' } }).body,",
			"\trender(root.Tabs, { props: { value: 'packed', onvaluechange: () => {}, children: packedChildren } }).body,",
			"\trender(root.Tooltip, { props: { trigger: packedTrigger, children: packedChildren, id: 'packed-tooltip' } }).body,",
			"\trender(root.MenuButton, { props: { trigger: packedTrigger, children: packedChildren, id: 'packed-menu' } }).body",
			'];',
			'',
			"const expansionFragments = ['<input', '<textarea', '<select', '<details', '<dialog', 'giu-accordion', '<nav', 'role=\"combobox\"', 'Packed navigation', '<table', 'giu-tabs', 'role=\"tooltip\"', 'aria-haspopup=\"menu\"'];",
			'',
			'for (const [index, fragment] of expansionFragments.entries()) {',
			'\tif (!expansionMarkup[index]?.includes(fragment)) {',
			"\t\tthrow new Error(`Packed component-expansion SSR check failed at index ${index}: ${fragment}`);",
			'\t}',
			'}',
			'',
			"console.log('Component-expansion packed SSR rendering passed.');",
			'',
			"if (typeof root.ImageLightbox !== 'function') {",
			"\tthrow new Error('ImageLightbox runtime export is missing.');",
			'}',
			'',
			"const imageLightboxActions = createRawSnippet(() => ({ render: () => '<button type=\"button\">Packed action</button>' }));",
			'const imageLightboxMarkup = render(root.ImageLightbox, {',
			'\tprops: {',
			'\t\topen: false,',
			'\t\tonopenchange: () => {},',
			"\t\tsrc: '/packed-image.jpg',",
			"\t\talt: 'Packed image',",
			"\t\tlabels: { dialog: 'Packed image preview', close: 'Close packed image' },",
			'\t\tactions: imageLightboxActions',
			'\t}',
			'}).body;',
			'',
			"if (!imageLightboxMarkup.includes('<dialog') || !imageLightboxMarkup.includes('Packed image preview') || !imageLightboxMarkup.includes('Packed image') || !imageLightboxMarkup.includes('Packed action')) {",
			"\tthrow new Error('ImageLightbox packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			'',
			"if (typeof root.ImageAttachmentControl !== 'function') {",
			"\tthrow new Error('ImageAttachmentControl runtime export is missing.');",
			'}',
			'',
			"if (typeof root.ImageFocalPointControl !== 'function') {",
			"\tthrow new Error('ImageFocalPointControl runtime export is missing.');",
			'}',
			'',
			"if (typeof root.AsyncOperationPanel !== 'function') {",
			"\tthrow new Error('AsyncOperationPanel runtime export is missing.');",
			'}',
			'',
			"if (typeof root.Button !== 'function') {",
			"\tthrow new Error('Button runtime export is missing.');",
			'}',
			'',
			"if (typeof root.Checkbox !== 'function') {",
			"\tthrow new Error('Checkbox runtime export is missing.');",
			'}',
			'',
			"const packedCheckbox = render(root.Checkbox, { props: { checked: true, name: 'packed', value: 'yes', required: true, 'aria-label': 'Packed checkbox', 'data-packed': 'checkbox' } }).body;",
			'',
			"if (!packedCheckbox.includes('<input') || !packedCheckbox.includes('type=\"checkbox\"') || !packedCheckbox.includes('checked') || !packedCheckbox.includes('name=\"packed\"') || !packedCheckbox.includes('value=\"yes\"') || !packedCheckbox.includes('aria-label=\"Packed checkbox\"')) {",
			"\tthrow new Error('Checkbox packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (typeof root.Radio !== 'function') {",
			"\tthrow new Error('Radio runtime export is missing.');",
			'}',
			'',
			"const packedRadio = render(root.Radio, { props: { group: 'packed', value: 'packed', name: 'packed-radio', required: true, 'aria-label': 'Packed radio', 'data-packed': 'radio' } }).body;",
			'',
			"if (!packedRadio.includes('<input') || !packedRadio.includes('type=\"radio\"') || !packedRadio.includes('checked') || !packedRadio.includes('name=\"packed-radio\"') || !packedRadio.includes('value=\"packed\"') || !packedRadio.includes('aria-label=\"Packed radio\"')) {",
			"\tthrow new Error('Radio packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (typeof root.IconButton !== 'function') {",
			"\tthrow new Error('IconButton runtime export is missing.');",
			'}',
			'',
			"if (typeof root.EditableList !== 'function' || typeof root.EditableListRow !== 'function' || typeof root.ReorderActions !== 'function' || typeof root.ReorderAnnouncement !== 'function') {",
			"\tthrow new Error('Editable-list runtime exports are missing.');",
			'}',
			'',
			"if (typeof root.FieldLabel !== 'function') {",
			"\tthrow new Error('FieldLabel runtime export is missing.');",
			'}',
			'',
			"if (typeof root.FieldDescription !== 'function' || typeof root.FieldError !== 'function') {",
			"\tthrow new Error('FieldDescription/FieldError runtime exports are missing.');",
			'}',
			'',
			"const packedFieldDescription = render(root.FieldDescription, { props: { id: 'packed-description', text: 'Packed description' } }).body;",
			"const packedStaticFieldError = render(root.FieldError, { props: { id: 'packed-static-error', text: 'Packed static error' } }).body;",
			"const packedLiveFieldError = render(root.FieldError, { props: { id: 'packed-live-error', text: 'Packed live error', announce: true } }).body;",
			'',
			"if (!packedFieldDescription.includes('<p') || !packedFieldDescription.includes('id=\"packed-description\"') || !packedFieldDescription.includes('Packed description') || packedFieldDescription.includes('role=') || packedFieldDescription.includes('aria-live=')) {",
			"\tthrow new Error('FieldDescription packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (!packedStaticFieldError.includes('<p') || !packedStaticFieldError.includes('id=\"packed-static-error\"') || !packedStaticFieldError.includes('Packed static error') || packedStaticFieldError.includes('role=') || packedStaticFieldError.includes('aria-live=')) {",
			"\tthrow new Error('Static FieldError packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (!packedLiveFieldError.includes('role=\"alert\"') || !packedLiveFieldError.includes('aria-live=\"assertive\"') || !packedLiveFieldError.includes('aria-atomic=\"true\"') || !packedLiveFieldError.includes('Packed live error')) {",
			"\tthrow new Error('Live FieldError packed-consumer SSR rendering is incorrect.');",
			'}',
			'',
			"if (typeof root.FormActions !== 'function') {",
			"\tthrow new Error('FormActions runtime export is missing.');",
			'}',
			'',
			"if (typeof root.PageIntro !== 'function') {",
			"\tthrow new Error('PageIntro runtime export is missing.');",
			'}',
			'',
			"if (typeof root.Panel !== 'function') {",
			"\tthrow new Error('Panel runtime export is missing.');",
			'}',
			'',
			"if (typeof root.Surface !== 'function') {",
			"\tthrow new Error('Surface runtime export is missing.');",
			'}',
			'',
			"const prohibitedHelpers = ['createImageAttachmentState', 'selectImageAttachmentFile', 'cancelImageAttachmentReplacement', 'chooseImageAttachmentRemoval', 'cancelImageAttachmentRemoval', 'normalizeImageAttachmentState', 'validateImageAttachmentFile', 'normalizeImageFocalPointValue', 'imageFocalPointFromClientPoint', 'moveImageFocalPointValue', 'normalizeFormActionsAlign', 'normalizePanelHeadingLevel', 'normalizeEditableListPosition', 'normalizeReorderActionsSize', 'normalizeIconButtonLabel'];",
			'if (prohibitedHelpers.some((name) => name in root)) {',
			"\tthrow new Error('Root runtime unexpectedly exposes an internal helper.');",
			'}',
			'',
			'const editableListMarkup = render(EditableListConsumer).body;',
			'const requiredEditableListMarkup = [',
			"\t'<fieldset',",
			"\t'<legend',",
			"\t'Gallery',",
			"\t'<ol',",
			"\t'<li',",
			"\t'data-giu-drag-handle',",
			"\t'aria-label=\"Drag packed hero image\"',",
			"\t'data-giu-drop-candidate=\"before\"',",
			"\t'aria-label=\"Move hero image up\"',",
			"\t'aria-label=\"Move hero image down\"',",
			"\t'id=\"packed-hero-reorder-context\"',",
			"\t'aria-label=\"Drag packed detail image\"',",
			"\t'Hero image, position 1 of 2',",
			"\t'aria-describedby=\"packed-hero-reorder-context\"',",
			"\t'disabled=\"\"',",
			"\t'role=\"status\"',",
			"\t'aria-live=\"polite\"',",
			"\t'aria-atomic=\"true\"'",
			'];',
			'',
			'if (',
			'\trequiredEditableListMarkup.some((fragment) => !editableListMarkup.includes(fragment)) ||',
			"\teditableListMarkup.includes('No images yet.') ||",
			"\teditableListMarkup.includes('Packed move') ||",
			"\teditableListMarkup.includes('draggable=') ||",
			"\teditableListMarkup.includes('aria-grabbed') ||",
			"\teditableListMarkup.includes('aria-dropeffect') ||",
			'\t(editableListMarkup.match(/type="button"/g) ?? []).length !== 4',
			') {',
			"\tthrow new Error('Packed EditableList composition server render is incorrect.');",
			'}',
			'',
			"console.log('Clean consumer runtime imports passed.');",
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'production-invalid-id.mjs'),
		[
			"import { createRawSnippet } from 'svelte';",
			"import { render } from 'svelte/server';",
			"import { SocialIcon, SocialLink } from 'giadaware-ui-components';",
			"import { IconButton } from 'giadaware-ui-components';",
			'',
			'const warnings = [];',
			'const originalWarn = console.warn;',
			'',
			'console.warn = (...args) => {',
			'\twarnings.push(args);',
			'};',
			'',
			'try {',
			'\tconst invalidIdResult = render(SocialIcon, {',
			"\t\tprops: { id: 'invalid-production-id' }",
			'\t});',
			'',
			"\tif (invalidIdResult.body.includes('<svg')) {",
			"\t\tthrow new Error('Invalid production ID rendered an SVG.');",
			'\t}',
			'',
			'\tconst missingLabelResult = render(SocialIcon, {',
			"\t\tprops: { id: 'github', decorative: false }",
			'\t});',
			'',
			"\tif (missingLabelResult.body.includes('<svg')) {",
			"\t\tthrow new Error('Missing production ariaLabel rendered an SVG.');",
			'\t}',
			'',
			'\tconst validSocialLinkResult = render(SocialLink, {',
			"\t\tprops: { id: 'github', href: '/github', label: 'GitHub profile', 'aria-label': 'Runtime override', 'aria-labelledby': 'runtime-name' }",
			'\t});',
			'',
			"\tif (!validSocialLinkResult.body.includes('<a') ||",
			"\t\t!validSocialLinkResult.body.includes('aria-label=\\\"GitHub profile\\\"') ||",
			"\t\tvalidSocialLinkResult.body.includes('Runtime override') ||",
			"\t\tvalidSocialLinkResult.body.includes('aria-labelledby=') ||",
			"\t\t!validSocialLinkResult.body.includes('aria-hidden=\\\"true\\\"')) {",
			"\t\tthrow new Error('Valid production SocialLink packed rendering is incorrect.');",
			'\t}',
			'',
			'\tconst blankSocialLinkHref = render(SocialLink, {',
			"\t\tprops: { id: 'github', href: '   ', label: 'GitHub profile' }",
			'\t});',
			'',
			'\tconst unnamedSocialLink = render(SocialLink, {',
			"\t\tprops: { id: 'github', href: '/github' }",
			'\t});',
			'',
			"\tif (blankSocialLinkHref.body.includes('<a') || unnamedSocialLink.body.includes('<a')) {",
			"\t\tthrow new Error('Invalid production SocialLink props rendered an anchor.');",
			'\t}',
			'',
			"\tconst icon = createRawSnippet(() => ({ render: () => '<span>Icon</span>' }));",
			'\tconst validIconButtonResult = render(IconButton, {',
			"\t\tprops: { label: 'Edit item', icon, 'aria-label': 'Runtime override', 'aria-labelledby': 'runtime-name' }",
			'\t});',
			'',
			"\tif (!validIconButtonResult.body.includes('<button') ||",
			"\t\t!validIconButtonResult.body.includes('aria-label=\\\"Edit item\\\"') ||",
			"\t\tvalidIconButtonResult.body.includes('aria-label=\\\"Runtime override\\\"') ||",
			"\t\tvalidIconButtonResult.body.includes('aria-labelledby=') ||",
			"\t\t!validIconButtonResult.body.includes('aria-hidden=\\\"true\\\"')) {",
			"\t\tthrow new Error('Valid production IconButton packed rendering is incorrect.');",
			'\t}',
			'',
			'\tconst blankIconButtonResult = render(IconButton, {',
			"\t\tprops: { label: '   ', icon }",
			'\t});',
			'',
			"\tif (blankIconButtonResult.body.includes('<button')) {",
			"\t\tthrow new Error('Blank production IconButton label rendered a button.');",
			'\t}',
			'',
			'\tif (warnings.length !== 0) {',
			"\t\tthrow new Error('Invalid production props emitted a warning.');",
			'\t}',
			'} finally {',
			'\tconsole.warn = originalWarn;',
			'}',
			'',
			"console.log('Production invalid-props behavior passed.');",
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'vite.production-invalid.config.mjs'),
		[
			"import { svelte } from '@sveltejs/vite-plugin-svelte';",
			"import { defineConfig } from 'vite';",
			'',
			'export default defineConfig({',
			'\tplugins: [svelte()],',
			'\tbuild: {',
			"\t\tssr: 'production-invalid-id.mjs',",
			"\t\toutDir: 'dist-production-invalid',",
			'\t\temptyOutDir: true,',
			'\t\trollupOptions: {',
			'\t\t\toutput: {',
			"\t\t\t\tentryFileNames: 'production-invalid.mjs'",
			'\t\t\t}',
			'\t\t}',
			'\t},',
			'\tssr: {',
			"\t\tnoExternal: ['giadaware-ui-components']",
			'\t}',
			'});',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'registry-only.mjs'),
		[
			"import { SOCIAL_ICON_IDS } from 'giadaware-ui-components';",
			'',
			"const expectedIds = ['instagram', 'facebook', 'x', 'github', 'github-sponsors'];",
			'',
			'if (JSON.stringify(SOCIAL_ICON_IDS) !== JSON.stringify(expectedIds)) {',
			"\tthrow new Error('Registry-only consumer received incorrect IDs.');",
			'}',
			'',
			"console.log('Registry-only consumer passed.');",
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'vite.registry.config.mjs'),
		[
			"import { writeFile } from 'node:fs/promises';",
			"import { svelte } from '@sveltejs/vite-plugin-svelte';",
			"import { defineConfig } from 'vite';",
			'',
			"const moduleManifest = new URL('./registry-modules.json', import.meta.url);",
			'',
			'const recordChunkModules = {',
			"\tname: 'record-chunk-modules',",
			'\tasync generateBundle(_options, bundle) {',
			'\t\tconst modules = Object.values(bundle)',
			"\t\t\t.filter((output) => output.type === 'chunk')",
			'\t\t\t.flatMap((chunk) => Object.keys(chunk.modules));',
			'',
			'\t\tawait writeFile(',
			'\t\t\tmoduleManifest,',
			"\t\t\tJSON.stringify([...new Set(modules)].sort(), null, 2) + '\\n'",
			'\t\t);',
			'\t}',
			'};',
			'',
			'export default defineConfig({',
			'\tplugins: [svelte(), recordChunkModules],',
			'\tbuild: {',
			"\t\tssr: 'registry-only.mjs',",
			"\t\toutDir: 'dist-registry',",
			'\t\temptyOutDir: true,',
			'\t\trollupOptions: {',
			'\t\t\toutput: {',
			"\t\t\t\tentryFileNames: 'registry.mjs'",
			'\t\t\t}',
			'\t\t}',
			'\t},',
			'\tssr: {',
			"\t\tnoExternal: ['giadaware-ui-components']",
			'\t}',
			'});',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'vite.config.mjs'),
		[
			"import { svelte } from '@sveltejs/vite-plugin-svelte';",
			"import { defineConfig } from 'vite';",
			'',
			'export default defineConfig({',
			'\tplugins: [svelte()],',
			'\tbuild: {',
			"\t\tssr: 'index.mjs',",
			"\t\toutDir: 'dist-ssr',",
			'\t\temptyOutDir: true,',
			'\t\trollupOptions: {',
			'\t\t\toutput: {',
			"\t\t\t\tentryFileNames: '[name].mjs'",
			'\t\t\t}',
			'\t\t}',
			'\t},',
			'\tssr: {',
			"\t\tnoExternal: ['giadaware-ui-components']",
			'\t}',
			'});',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'verify-svelte.mjs'),
		[
			"import { realpath } from 'node:fs/promises';",
			"import { createRequire } from 'node:module';",
			'',
			'const consumerRequire = createRequire(import.meta.url);',
			'const packageRequire = createRequire(',
			"\tnew URL('./node_modules/giadaware-ui-components/package.json', import.meta.url)",
			');',
			'',
			"const consumerResolution = await realpath(consumerRequire.resolve('svelte'));",
			"const packageResolution = await realpath(packageRequire.resolve('svelte'));",
			'',
			'if (consumerResolution !== packageResolution) {',
			"\tthrow new Error('Package and consumer resolve different Svelte runtimes.');",
			'}',
			'',
			'console.log(',
			'\tJSON.stringify(',
			'\t\t{ consumerResolution, packageResolution },',
			'\t\tnull,',
			'\t\t2',
			'\t)',
			');',
			"console.log('Single Svelte runtime resolution passed.');",
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'index.ts'),
		[
			"import { FormStatus, SOCIAL_ICON_IDS, SocialIcon, SocialLink } from 'giadaware-ui-components';",
			"import type { FormStatusTone, SocialIconId, SocialLinkProps } from 'giadaware-ui-components';",
			"import type { ComponentProps, Snippet } from 'svelte';",
			"import { ImageLightbox } from 'giadaware-ui-components';",
			"import type { ImageLightboxLabels, ImageLightboxProps } from 'giadaware-ui-components';",
			"import { AsyncOperationPanel, Button, Checkbox, EditableList, EditableListRow, FieldDescription, FieldError, FieldLabel, FormActions, IconButton, ImageAttachmentControl, ImageFocalPointControl, PageIntro, Panel, Radio, ReorderActions, ReorderAnnouncement, Surface } from 'giadaware-ui-components';",
			"import type { AsyncOperationPanelProps, AsyncOperationProgress, AsyncOperationState, ButtonProps, ButtonSize, ButtonVariant, CheckboxProps, EditableListProps, EditableListRowDrag, EditableListRowDragCancelReason, EditableListRowDragCandidate, EditableListRowDropPosition, EditableListRowProps, FieldDescriptionProps, FieldErrorProps, FieldLabelProps, FormActionsAlign, FormActionsProps, IconButtonProps, ImageAttachmentControlLabels, ImageAttachmentCurrentImage, ImageAttachmentDropzoneOptions, ImageAttachmentFileValidator, ImageAttachmentIntent, ImageAttachmentState, ImageAttachmentValidationError, ImageFocalPointControlProps, ImageFocalPointImage, ImageFocalPointValue, PageIntroProps, PanelHeadingLevel, PanelProps, RadioProps, RadioValue, ReorderActionsPositionContext, ReorderActionsProps, ReorderActionsSize, ReorderAnnouncementKey, ReorderAnnouncementProps, SurfaceProps } from 'giadaware-ui-components';",
			'',
			"const id: SocialIconId = 'github-sponsors';",
			"const tone: FormStatusTone = 'warning';",
			"const imageLightboxLabels: ImageLightboxLabels = { dialog: 'Packed preview', close: 'Close preview' };",
			'declare const imageLightboxActions: Snippet;',
			"const imageLightboxProps: ImageLightboxProps = { open: false, onopenchange: (open) => { void open; }, src: '/packed.jpg', alt: 'Packed image', labels: imageLightboxLabels, actions: imageLightboxActions };",
			"const imageLightboxComponentProps: ComponentProps<typeof ImageLightbox> = imageLightboxProps;",
			'void imageLightboxComponentProps;',

			'const formStatusProps: ComponentProps<typeof FormStatus> = {',
			"\tmessage: 'Review required',",
			'\ttone,',
			'\tdurationMs: null',
			'};',
			'',
			"// @ts-expect-error FormStatusTone is a closed union.",
			"const invalidTone: FormStatusTone = 'neutral';",
			'',
			'const informativeProps: ComponentProps<typeof SocialIcon> = {',
			"\tid: 'github',",
			'\tdecorative: false,',
			"\tariaLabel: 'GitHub profile'",
			'};',
			'',
			'// @ts-expect-error Informative icons require ariaLabel.',
			'const missingInformativeLabel: ComponentProps<typeof SocialIcon> = {',
			"\tid: 'github',",
			'\tdecorative: false',
			'};',
			'',
			'declare const socialLinkChildren: Snippet;',
			"const socialLinkProps: SocialLinkProps = { id: 'github', href: '/github', children: socialLinkChildren, target: '_blank', rel: 'me noreferrer', 'aria-describedby': 'github-help', 'data-analytics': 'github', onclick: (event) => event.currentTarget.focus() };",
			'const socialLinkComponentProps: ComponentProps<typeof SocialLink> = socialLinkProps;',
			"const iconOnlySocialLinkProps: SocialLinkProps = { id: 'instagram', href: '/instagram', label: 'Instagram profile' };",
			'// @ts-expect-error SocialLink href is required.',
			"const missingSocialLinkHref: SocialLinkProps = { id: 'github', label: 'GitHub profile' };",
			'// @ts-expect-error SocialLink reserves aria-label for its naming contract.',
			"const unsupportedSocialLinkAriaLabel: SocialLinkProps = { id: 'github', href: '/github', label: 'GitHub profile', 'aria-label': 'Override' };",
			'// @ts-expect-error SocialLink reserves aria-labelledby for its naming contract.',
			"const unsupportedSocialLinkAriaLabelledby: SocialLinkProps = { id: 'github', href: '/github', label: 'GitHub profile', 'aria-labelledby': 'other-name' };",
			'',
			"const attachmentIntent: ImageAttachmentIntent = 'keep';",
			"const attachmentState: ImageAttachmentState = { intent: attachmentIntent, file: null };",
			"const attachmentImage: ImageAttachmentCurrentImage = { src: '/image.png', alt: 'Current image' };",
			"const attachmentLabels: ImageAttachmentControlLabels = { input: 'Choose image', cancelReplacement: 'Cancel replacement', remove: 'Remove image', cancelRemoval: 'Cancel removal', keepExistingStatus: 'Existing image kept', keepEmptyStatus: 'No image selected', replaceStatus: 'Replacement selected', removeStatus: 'Image will be removed', replacementPreviewAlt: 'Replacement preview' };",
			"const attachmentDropzone: ImageAttachmentDropzoneOptions = { instructions: 'Drop image', activeInstructions: 'Release image' };",
			"const attachmentError: ImageAttachmentValidationError = { code: 'custom', message: 'Invalid image' };",
			'const attachmentValidator: ImageAttachmentFileValidator = (file) => file.size === 0 ? attachmentError : null;',
			'const attachmentRequiredProps: ComponentProps<typeof ImageAttachmentControl> = { value: attachmentState, onvaluechange: (value: ImageAttachmentState) => { void value; }, invalidTypeMessage: \'Wrong type\', tooLargeMessage: \'Too large\', labels: attachmentLabels };',
			'const attachmentCompleteProps: ComponentProps<typeof ImageAttachmentControl> = { ...attachmentRequiredProps, currentImage: attachmentImage, disabled: false, dropzone: attachmentDropzone, accept: \'image/*\', maxSizeBytes: 1000000, validator: attachmentValidator, name: \'image\', id: \'image-input\', class: \'attachment\', style: \'max-width: 20rem\' };',
			"const focalPointValue: ImageFocalPointValue = { x: 0.25, y: 0.75 };",
			"const focalPointImage: ImageFocalPointImage = { src: '/image.png', alt: 'Current image' };",
			"const focalPointProps: ImageFocalPointControlProps = { image: focalPointImage, value: focalPointValue, onvaluechange: (value) => { void value; }, label: 'Set image focal point', disabled: false, id: 'image-focal-point', class: 'focal-point', style: 'max-width: 20rem' };",
			'const focalPointComponentProps: ComponentProps<typeof ImageFocalPointControl> = focalPointProps;',
			'declare const operationAction: Snippet;',
			"const operationState: AsyncOperationState = 'running';",
			"const operationProgress: AsyncOperationProgress = { mode: 'determinate', label: 'Build progress', value: 2.5, max: 10 };",
			"const operationProps: AsyncOperationPanelProps = { state: operationState, title: 'Build', action: operationAction, busyLabel: 'Build running', progress: operationProgress };",
			'const operationComponentProps: ComponentProps<typeof AsyncOperationPanel> = { ...operationProps, technicalDetails: \'Build output\', technicalDetailsLabel: \'Technical details\', technicalDetailsInitiallyExpanded: false, headingLevel: 3, class: \'operation\', style: \'max-width: 30rem\' };',
			'declare const buttonChildren: Snippet;',
			'declare const buttonLeading: Snippet;',
			'declare const buttonTrailing: Snippet;',
			"const buttonVariant: ButtonVariant = 'danger';",
			"const buttonSize: ButtonSize = 'compact';",
			"const buttonProps: ButtonProps = { children: buttonChildren, leading: buttonLeading, trailing: buttonTrailing, variant: buttonVariant, size: buttonSize, type: 'submit', name: 'intent', value: 'remove', 'aria-label': 'Remove item', 'data-testid': 'remove', onclick: (event) => event.currentTarget.focus() };",
			'const buttonComponentProps: ComponentProps<typeof Button> = buttonProps;',
			"const checkboxProps: CheckboxProps = { checked: true, disabled: false, required: true, name: 'packed-checkbox', value: 'yes', form: 'packed-form', autofocus: true, 'aria-label': 'Packed checkbox', 'data-testid': 'packed-checkbox', onchange: (event) => { void event.currentTarget.checked; }, class: 'packed-checkbox', style: '--giu-checkbox-size: 1.25rem' };",
			'const checkboxComponentProps: ComponentProps<typeof Checkbox> = checkboxProps;',
			"const radioValue: RadioValue = 'packed-radio';",
			"const radioProps: RadioProps = { group: radioValue, value: radioValue, name: 'packed-radio', required: true, 'aria-label': 'Packed radio', 'data-testid': 'packed-radio', onchange: (event) => { void event.currentTarget.checked; }, class: 'packed-radio', style: '--giu-radio-size: 1.25rem' };",
			'const radioComponentProps: ComponentProps<typeof Radio> = radioProps;',
			'declare const iconButtonIcon: Snippet;',
			"const iconButtonProps: IconButtonProps = { label: 'Edit item', icon: iconButtonIcon, variant: buttonVariant, size: buttonSize, type: 'button', disabled: false, 'aria-describedby': 'edit-help', 'aria-pressed': false, onclick: (event) => event.currentTarget.focus() };",
			'const iconButtonComponentProps: ComponentProps<typeof IconButton> = iconButtonProps;',
			"const fieldLabelProps: FieldLabelProps = { label: 'Email', hint: 'Used for notifications', required: true, optional: false, requiredLabel: 'Required', optionalLabel: 'Optional', hintId: 'email-hint', class: 'field-label', style: '--giu-field-label-row-gap: 0.5rem' };",
			'const fieldLabelComponentProps: ComponentProps<typeof FieldLabel> = fieldLabelProps;',
			"const fieldDescriptionProps: FieldDescriptionProps = { text: 'Used for notifications', id: 'email-description', class: 'field-description', style: '--giu-field-description-size: 1rem' };",
			'const fieldDescriptionComponentProps: ComponentProps<typeof FieldDescription> = fieldDescriptionProps;',
			"const fieldErrorProps: FieldErrorProps = { text: 'Enter a valid email', id: 'email-error', announce: true, class: 'field-error', style: '--giu-field-error-size: 1rem' };",
			'const fieldErrorComponentProps: ComponentProps<typeof FieldError> = fieldErrorProps;',
			'declare const formActionsChildren: Snippet;',
			"const formActionsAlign: FormActionsAlign = 'space-between';",
			"const formActionsProps: FormActionsProps = { children: formActionsChildren, align: formActionsAlign, wrap: false, class: 'actions', style: '--giu-form-actions-gap: 1rem' };",
			'const formActionsComponentProps: ComponentProps<typeof FormActions> = formActionsProps;',
			'declare const listChildren: Snippet;',
			'declare const rowFields: Snippet;',
			'const editableListProps: EditableListProps = { legend: \'Gallery\', children: listChildren, isEmpty: false };',
			"const editableListRowDropPosition: EditableListRowDropPosition = 'before';",
			"const editableListRowDragCandidate: EditableListRowDragCandidate = { sourceId: 'packed-hero', targetId: 'packed-detail', position: editableListRowDropPosition };",
			"const editableListRowDragCancelReason: EditableListRowDragCancelReason = 'escape';",
			"const editableListRowDrag: EditableListRowDrag = { id: 'packed-hero', label: 'Drag packed hero image', candidate: { sourceId: 'packed-hero', targetId: 'packed-detail', position: 'after' }, onDragStart: (sourceId) => { void sourceId; }, onDragCandidate: (candidate) => { void candidate; }, onDrop: (candidate) => { void candidate; }, onDragCancel: (reason) => { void reason; } };",
			'const editableListRowProps: EditableListRowProps = { position: 1, fields: rowFields, drag: editableListRowDrag };',
			"const reorderSize: ReorderActionsSize = 'compact';",
			"const reorderPositionContext: ReorderActionsPositionContext = { id: 'packed-reorder-context', text: 'Packed image, position 1 of 2' };",
			"const reorderActionsProps: ReorderActionsProps = { moveUpLabel: 'Move up', moveDownLabel: 'Move down', onMoveUp: () => {}, onMoveDown: () => {}, positionContext: reorderPositionContext, size: reorderSize };",
			"const reorderAnnouncementKey: ReorderAnnouncementKey = 'packed-event';",
			"const reorderAnnouncementProps: ReorderAnnouncementProps = { message: 'Moved image', eventKey: reorderAnnouncementKey, class: 'announcement', style: '--giu-reorder-announcement-size: 2px' };",
			"const nullableReorderAnnouncementProps: ReorderAnnouncementProps = { message: null, eventKey: null };",
			'const editableListComponentProps: ComponentProps<typeof EditableList> = editableListProps;',
			'const editableListRowComponentProps: ComponentProps<typeof EditableListRow> = editableListRowProps;',
			'const reorderActionsComponentProps: ComponentProps<typeof ReorderActions> = reorderActionsProps;',
			'const reorderAnnouncementComponentProps: ComponentProps<typeof ReorderAnnouncement> = reorderAnnouncementProps;',
			'declare const pageIntroChildren: Snippet;',
			"const pageIntroProps: PageIntroProps = { children: pageIntroChildren, class: 'intro', style: '--giu-page-intro-margin: 0' };",
			'const pageIntroComponentProps: ComponentProps<typeof PageIntro> = pageIntroProps;',
			'declare const panelChildren: Snippet;',
			'declare const panelDescription: Snippet;',
			'declare const panelActions: Snippet;',
			'declare const panelFooter: Snippet;',
			'const panelHeadingLevel: PanelHeadingLevel = 4;',
			"const panelProps: PanelProps = { title: 'Settings', children: panelChildren, description: panelDescription, actions: panelActions, footer: panelFooter, headingLevel: panelHeadingLevel, id: 'settings-panel', class: 'panel', style: '--giu-panel-gap: 1.5rem' };",
			'const panelComponentProps: ComponentProps<typeof Panel> = panelProps;',
			'declare const surfaceChildren: Snippet;',
			"const surfaceProps: SurfaceProps = { children: surfaceChildren, class: 'surface', style: '--giu-surface-padding: 2rem' };",
			'const surfaceComponentProps: ComponentProps<typeof Surface> = surfaceProps;',
			'// @ts-expect-error Panel title is required.',
			"const missingPanelTitle: PanelProps = { children: panelChildren };",
			'// @ts-expect-error Panel children are required.',
			"const missingPanelChildren: PanelProps = { title: 'Settings' };",
			'// @ts-expect-error Surface children are required.',
			'const missingSurfaceChildren: SurfaceProps = {};',
			'// @ts-expect-error Surface does not expose arbitrary div attributes.',
			"const unsupportedSurfaceRole: SurfaceProps = { children: surfaceChildren, role: 'region' };",
			'// @ts-expect-error PanelHeadingLevel is closed.',
			'const invalidPanelHeadingLevel: PanelHeadingLevel = 1;',
			'// @ts-expect-error Panel does not expose arbitrary section attributes.',
			"const unsupportedPanelRole: PanelProps = { title: 'Settings', children: panelChildren, role: 'region' };",
			'// @ts-expect-error PageIntro children are required.',
			'const missingPageIntroChildren: PageIntroProps = {};',
			'// @ts-expect-error PageIntro does not expose arbitrary paragraph attributes.',
			"const unsupportedPageIntroRole: PageIntroProps = { children: pageIntroChildren, role: 'note' };",
			'// @ts-expect-error FormActions children are required.',
			'const missingFormActionsChildren: FormActionsProps = {};',
			'// @ts-expect-error FormActionsAlign is closed.',
			"const invalidFormActionsAlign: FormActionsAlign = 'distributed';",
			'// @ts-expect-error FormActions wrap must be boolean.',
			"const invalidFormActionsWrap: FormActionsProps = { children: formActionsChildren, wrap: 'yes' };",
			'// @ts-expect-error FormActions does not expose arbitrary div attributes.',
			"const unsupportedFormActionsRole: FormActionsProps = { children: formActionsChildren, role: 'group' };",
			'// @ts-expect-error ReorderAnnouncement message is required.',
			'const missingReorderAnnouncementMessage: ReorderAnnouncementProps = { eventKey: 1 };',
			'// @ts-expect-error ReorderAnnouncement eventKey is required.',
			"const missingReorderAnnouncementEventKey: ReorderAnnouncementProps = { message: 'Moved image' };",
			'// @ts-expect-error ReorderAnnouncementKey is string or number only.',
			'const invalidReorderAnnouncementKey: ReorderAnnouncementKey = false;',
			'// @ts-expect-error EditableListRowDrag id is required.',
			"const missingEditableListRowDragId: EditableListRowDrag = { label: 'Drag image', onDrop: () => {} };",
			'// @ts-expect-error EditableListRowDrag label is required.',
			"const missingEditableListRowDragLabel: EditableListRowDrag = { id: 'packed-hero', onDrop: () => {} };",
			'// @ts-expect-error EditableListRowDrag onDrop is required.',
			"const missingEditableListRowDragDrop: EditableListRowDrag = { id: 'packed-hero', label: 'Drag image' };",
			'// @ts-expect-error EditableListRowDropPosition is closed.',
			"const invalidEditableListRowDropPosition: EditableListRowDropPosition = 'inside';",
			'// @ts-expect-error EditableListRowDragCandidate sourceId is required.',
			"const missingEditableListRowDragCandidateSource: EditableListRowDragCandidate = { targetId: 'packed-detail', position: 'before' };",
			'// @ts-expect-error EditableListRowDragCancelReason is closed.',
			"const invalidEditableListRowDragCancelReason: EditableListRowDragCancelReason = 'drop';",
			'// @ts-expect-error ReorderActionsPositionContext id is required.',
			"const missingReorderPositionContextId: ReorderActionsPositionContext = { text: 'Packed image, position 1 of 2' };",
			'// @ts-expect-error ReorderActionsPositionContext text is required.',
			"const missingReorderPositionContextText: ReorderActionsPositionContext = { id: 'packed-reorder-context' };",
			'// @ts-expect-error ReorderActions does not accept numeric position.',
			"const unsupportedReorderActionsPosition: ReorderActionsProps = { moveUpLabel: 'Move up', moveDownLabel: 'Move down', onMoveUp: () => {}, onMoveDown: () => {}, position: 1 };",
			'// @ts-expect-error ReorderActions does not accept numeric total.',
			"const unsupportedReorderActionsTotal: ReorderActionsProps = { moveUpLabel: 'Move up', moveDownLabel: 'Move down', onMoveUp: () => {}, onMoveDown: () => {}, total: 2 };",
			'// @ts-expect-error FieldLabel label is required.',
			'const missingFieldLabelLabel: FieldLabelProps = {};',
			'// @ts-expect-error FieldDescription text is required.',
			'const missingFieldDescriptionText: FieldDescriptionProps = {};',
			'// @ts-expect-error FieldError text is required.',
			'const missingFieldErrorText: FieldErrorProps = {};',
			'// @ts-expect-error FieldLabel does not expose control-association attributes.',
			"const unsupportedFieldLabelFor: FieldLabelProps = { label: 'Email', for: 'email' };",
			'// @ts-expect-error Button children are required.',
			'const missingButtonChildren: ButtonProps = { type: \'button\' };',
			'// @ts-expect-error Checkbox does not accept children.',
			"const unsupportedCheckboxChildren: CheckboxProps = { children: buttonChildren };",
			'// @ts-expect-error Checkbox fixes its native type.',
			"const unsupportedCheckboxType: CheckboxProps = { type: 'checkbox' };",
			'// @ts-expect-error IconButton label is required.',
			'const missingIconButtonLabel: IconButtonProps = { icon: iconButtonIcon };',
			'// @ts-expect-error IconButton icon is required.',
			"const missingIconButtonIcon: IconButtonProps = { label: 'Edit item' };",
			'// @ts-expect-error IconButton reserves aria-label for its label prop.',
			"const unsupportedIconButtonAriaLabel: IconButtonProps = { label: 'Edit item', icon: iconButtonIcon, 'aria-label': 'Override' };",
			'// @ts-expect-error IconButton reserves aria-labelledby for its label prop.',
			"const unsupportedIconButtonAriaLabelledby: IconButtonProps = { label: 'Edit item', icon: iconButtonIcon, 'aria-labelledby': 'other-name' };",
			'// @ts-expect-error ButtonVariant is closed.',
			"const invalidButtonVariant: ButtonVariant = 'quiet';",
			'// @ts-expect-error Native button type is closed.',
			"const invalidButtonType: ButtonProps = { children: buttonChildren, type: 'link' };",
			'// @ts-expect-error Running requires busyLabel.',
			"const missingBusyLabel: AsyncOperationPanelProps = { state: 'running', title: 'Build', action: operationAction };",
			'// @ts-expect-error Idle rejects progress.',
			"const idleOperationProgress: AsyncOperationPanelProps = { state: 'idle', title: 'Build', action: operationAction, progress: operationProgress };",
			'// @ts-expect-error Terminal states reject progress.',
			"const terminalOperationProgress: AsyncOperationPanelProps = { state: 'success', title: 'Build', action: operationAction, message: 'Built', progress: operationProgress };",
			'// @ts-expect-error Determinate progress requires max.',
			"const invalidOperationProgress: AsyncOperationProgress = { mode: 'determinate', label: 'Build progress', value: 2.5 };",
			"// @ts-expect-error AsyncOperationState is closed.",
			"const invalidOperationState: AsyncOperationState = 'complete';",
			"// @ts-expect-error Dropzone instructions are required.",
			"const invalidAttachmentDropzone: ImageAttachmentDropzoneOptions = { activeInstructions: 'Release image' };",
			"// @ts-expect-error ImageAttachmentIntent is closed.",
			"const invalidAttachmentIntent: ImageAttachmentIntent = 'archive';",
			'// @ts-expect-error Required ImageAttachmentControl props are missing.',
			'const missingAttachmentProps: ComponentProps<typeof ImageAttachmentControl> = { value: attachmentState };',
			'// @ts-expect-error ImageFocalPointControl requires an image.',
			"const missingFocalPointImage: ImageFocalPointControlProps = { value: focalPointValue, onvaluechange: () => {}, label: 'Set focal point' };",
			'// @ts-expect-error ImageFocalPointValue requires numeric coordinates.',
			"const invalidFocalPointValue: ImageFocalPointValue = { x: '0.5', y: 0.5 };",
			'// @ts-expect-error Internal helpers are not public root exports.',
			"import { createImageAttachmentState } from 'giadaware-ui-components';",
			'// @ts-expect-error Panel normalization helper is not a public root export.',
			"import { normalizePanelHeadingLevel } from 'giadaware-ui-components';",
			'// @ts-expect-error AsyncOperationPanel progress normalization remains internal.',
			"import { normalizeAsyncOperationProgress } from 'giadaware-ui-components';",
			'',
			'// @ts-expect-error ImageFocalPointControl value normalization remains internal.',
			"import { normalizeImageFocalPointValue } from 'giadaware-ui-components';",
			'// @ts-expect-error ImageFocalPointControl pointer mapping remains internal.',
			"import { imageFocalPointFromClientPoint } from 'giadaware-ui-components';",
			'// @ts-expect-error ImageFocalPointControl keyboard movement remains internal.',
			"import { moveImageFocalPointValue } from 'giadaware-ui-components';",
			'void id;',
			'void tone;',
			'void formStatusProps;',
			'void invalidTone;',
			'void informativeProps;',
			'void missingInformativeLabel;',
			'void SOCIAL_ICON_IDS;',
			'void FormStatus;',
			'void SocialIcon;',
			'void SocialLink;',
			'void socialLinkComponentProps;',
			'void iconOnlySocialLinkProps;',
			'void missingSocialLinkHref;',
			'void unsupportedSocialLinkAriaLabel;',
			'void unsupportedSocialLinkAriaLabelledby;',
			'void attachmentCompleteProps;',
			'void invalidAttachmentDropzone;',
			'void focalPointComponentProps;',
			'void missingFocalPointImage;',
			'void invalidFocalPointValue;',
			'void operationComponentProps;',
			'void buttonComponentProps;',
			'void checkboxComponentProps;',
			'void radioComponentProps;',
			'void unsupportedCheckboxChildren;',
			'void unsupportedCheckboxType;',
			'void iconButtonComponentProps;',
			'void fieldLabelComponentProps;',
			'void fieldDescriptionComponentProps;',
			'void fieldErrorComponentProps;',
			'void formActionsComponentProps;',
			'void editableListComponentProps;',
			'void editableListRowComponentProps;',
			'void editableListRowDropPosition;',
			'void editableListRowDragCandidate;',
			'void editableListRowDragCancelReason;',
			'void reorderPositionContext;',
			'void reorderActionsComponentProps;',
			'void nullableReorderAnnouncementProps;',
			'void reorderAnnouncementComponentProps;',
			'void pageIntroComponentProps;',
			'void panelComponentProps;',
			'void surfaceComponentProps;',
			'void missingPanelTitle;',
			'void missingPanelChildren;',
			'void missingSurfaceChildren;',
			'void unsupportedSurfaceRole;',
			'void invalidPanelHeadingLevel;',
			'void unsupportedPanelRole;',
			'void missingPageIntroChildren;',
			'void unsupportedPageIntroRole;',
			'void missingFormActionsChildren;',
			'void invalidFormActionsAlign;',
			'void invalidFormActionsWrap;',
			'void unsupportedFormActionsRole;',
			'void missingReorderAnnouncementMessage;',
			'void missingReorderAnnouncementEventKey;',
			'void invalidReorderAnnouncementKey;',
			'void missingEditableListRowDragId;',
			'void missingEditableListRowDragLabel;',
			'void missingEditableListRowDragDrop;',
			'void invalidEditableListRowDropPosition;',
			'void missingEditableListRowDragCandidateSource;',
			'void invalidEditableListRowDragCancelReason;',
			'void missingReorderPositionContextId;',
			'void missingReorderPositionContextText;',
			'void unsupportedReorderActionsPosition;',
			'void unsupportedReorderActionsTotal;',
			'void missingFieldLabelLabel;',
			'void missingFieldDescriptionText;',
			'void missingFieldErrorText;',
			'void unsupportedFieldLabelFor;',
			'void missingButtonChildren;',
			'void missingIconButtonLabel;',
			'void missingIconButtonIcon;',
			'void unsupportedIconButtonAriaLabel;',
			'void unsupportedIconButtonAriaLabelledby;',
			'void invalidButtonVariant;',
			'void invalidButtonType;',
			'void operationProgress;',
			'void idleOperationProgress;',
			'void terminalOperationProgress;',
			'void invalidOperationProgress;',
			'void invalidOperationState;',
			'void invalidAttachmentIntent;',
			'void missingAttachmentProps;',
			'void createImageAttachmentState;',
			'void normalizePanelHeadingLevel;',
			'void normalizeAsyncOperationProgress;',
			'void normalizeImageFocalPointValue;',
			'void imageFocalPointFromClientPoint;',
			'void moveImageFocalPointValue;',
			''
		].join('\n')
	);


	await writeFile(
		join(consumerDirectory, 'component-expansion.ts'),
		[
			"import { Accordion, AccordionItem, Combobox, Dialog, Disclosure, MenuButton, MenuItem, MenuSeparator, NavList, Pagination, Select, Tab, TabList, TabPanel, Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow, Tabs, TextInput, Textarea, Tooltip } from 'giadaware-ui-components';",
			"import type { AccordionItemProps, AccordionProps, ComboboxOption, ComboboxProps, ComboboxValue, DialogProps, DisclosureProps, MenuButtonProps, MenuItemProps, MenuSeparatorProps, NavListCurrent, NavListItem, NavListProps, PaginationLabels, PaginationProps, SelectMultipleProps, SelectMultipleValue, SelectProps, SelectSingleProps, SelectSingleValue, TabListProps, TabPanelProps, TabProps, TableBodyProps, TableCaptionProps, TableCellProps, TableHeadProps, TableHeaderCellProps, TableProps, TableRowProps, TabsActivation, TabsOrientation, TabsProps, TabsValue, TextareaProps, TextareaResize, TextareaValue, TextInputProps, TextInputType, TextInputValue, TooltipProps, TooltipTriggerProps } from 'giadaware-ui-components';",
			"import type { ComponentProps } from 'svelte';",
			'',
			'type PackedRuntimeProps = [',
			'\tComponentProps<typeof Accordion>,',
			'\tComponentProps<typeof AccordionItem>,',
			'\tComponentProps<typeof Combobox>,',
			'\tComponentProps<typeof Dialog>,',
			'\tComponentProps<typeof Disclosure>,',
			'\tComponentProps<typeof MenuButton>,',
			'\tComponentProps<typeof MenuItem>,',
			'\tComponentProps<typeof MenuSeparator>,',
			'\tComponentProps<typeof NavList>,',
			'\tComponentProps<typeof Pagination>,',
			'\tComponentProps<typeof Select>,',
			'\tComponentProps<typeof Tab>,',
			'\tComponentProps<typeof TabList>,',
			'\tComponentProps<typeof TabPanel>,',
			'\tComponentProps<typeof Table>,',
			'\tComponentProps<typeof TableBody>,',
			'\tComponentProps<typeof TableCaption>,',
			'\tComponentProps<typeof TableCell>,',
			'\tComponentProps<typeof TableHead>,',
			'\tComponentProps<typeof TableHeaderCell>,',
			'\tComponentProps<typeof TableRow>,',
			'\tComponentProps<typeof Tabs>,',
			'\tComponentProps<typeof TextInput>,',
			'\tComponentProps<typeof Textarea>,',
			'\tComponentProps<typeof Tooltip>',
			'];',
			'',
			'type PackedPublicContracts = [',
			'\tAccordionItemProps, AccordionProps,',
			'\tComboboxOption, ComboboxProps, ComboboxValue,',
			'\tDialogProps, DisclosureProps,',
			'\tMenuButtonProps, MenuItemProps, MenuSeparatorProps,',
			'\tNavListCurrent, NavListItem, NavListProps,',
			'\tPaginationLabels, PaginationProps,',
			'\tSelectMultipleProps, SelectMultipleValue, SelectProps, SelectSingleProps, SelectSingleValue,',
			'\tTabListProps, TabPanelProps, TabProps,',
			'\tTableBodyProps, TableCaptionProps, TableCellProps, TableHeadProps, TableHeaderCellProps, TableProps, TableRowProps,',
			'\tTabsActivation, TabsOrientation, TabsProps, TabsValue,',
			'\tTextareaProps, TextareaResize, TextareaValue,',
			'\tTextInputProps, TextInputType, TextInputValue,',
			'\tTooltipProps, TooltipTriggerProps',
			'];',
			'',
			'declare const runtimeProps: PackedRuntimeProps;',
			'declare const publicContracts: PackedPublicContracts;',
			'void runtimeProps;',
			'void publicContracts;',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'tsconfig.json'),
		JSON.stringify(
			{
				compilerOptions: {
					module: 'ESNext',
					moduleResolution: 'Bundler',
					allowArbitraryExtensions: true,
					strict: true,
					skipLibCheck: true,
					noEmit: true
				},
				include: ['index.ts', 'component-expansion.ts']
			},
			null,
			2
		) + '\n'
	);

	await writeFile(
		join(consumerDirectory, 'nodenext.ts'),
		[
			"import { FormStatus } from 'giadaware-ui-components';",
			"import type { FormStatusTone } from 'giadaware-ui-components';",
			"import { AsyncOperationPanel, Button, Checkbox, FieldDescription, FieldError, FieldLabel, FormActions, IconButton, ImageAttachmentControl, ImageFocalPointControl, PageIntro, Panel, Radio, Surface } from 'giadaware-ui-components';",
			"import type { AsyncOperationPanelProps, AsyncOperationProgress, AsyncOperationState, ButtonProps, ButtonVariant, CheckboxProps, FieldDescriptionProps, FieldErrorProps, FieldLabelProps, FormActionsAlign, FormActionsProps, IconButtonProps, ImageAttachmentControlLabels, ImageAttachmentDropzoneOptions, ImageAttachmentIntent, ImageAttachmentState, ImageFocalPointControlProps, ImageFocalPointImage, ImageFocalPointValue, PageIntroProps, PanelHeadingLevel, PanelProps, RadioProps, RadioValue, SurfaceProps } from 'giadaware-ui-components';",
			"import type { ComponentProps, Snippet } from 'svelte';",
			"import { ImageLightbox } from 'giadaware-ui-components';",
			"import type { ImageLightboxLabels, ImageLightboxProps } from 'giadaware-ui-components';",
			'',
			"const tone: FormStatusTone = 'success';",
			"const imageLightboxLabels: ImageLightboxLabels = { dialog: 'Packed preview', close: 'Close preview' };",
			'declare const imageLightboxActions: Snippet;',
			"const imageLightboxProps: ImageLightboxProps = { open: false, onopenchange: (open) => { void open; }, src: '/packed.jpg', alt: 'Packed image', labels: imageLightboxLabels, actions: imageLightboxActions };",
			"const imageLightboxComponentProps: ComponentProps<typeof ImageLightbox> = imageLightboxProps;",
			'void imageLightboxComponentProps;',

			'// @ts-expect-error FormStatusTone is a closed union.',
			"const invalidTone: FormStatusTone = 'neutral';",
			'',
			"const attachmentState: ImageAttachmentState = { intent: 'keep', file: null };",
			"const attachmentLabels: ImageAttachmentControlLabels = { input: 'Choose image', cancelReplacement: 'Cancel replacement', remove: 'Remove image', cancelRemoval: 'Cancel removal', keepExistingStatus: 'Existing image kept', keepEmptyStatus: 'No image selected', replaceStatus: 'Replacement selected', removeStatus: 'Image will be removed', replacementPreviewAlt: 'Replacement preview' };",
			"const attachmentDropzone: ImageAttachmentDropzoneOptions = { instructions: 'Drop image' };",
			'const attachmentProps: ComponentProps<typeof ImageAttachmentControl> = { value: attachmentState, onvaluechange: (value: ImageAttachmentState) => { void value; }, dropzone: attachmentDropzone, invalidTypeMessage: \'Wrong type\', tooLargeMessage: \'Too large\', labels: attachmentLabels };',
			"const focalPointValue: ImageFocalPointValue = { x: 0.25, y: 0.75 };",
			"const focalPointImage: ImageFocalPointImage = { src: '/image.png', alt: 'Current image' };",
			"const focalPointProps: ImageFocalPointControlProps = { image: focalPointImage, value: focalPointValue, onvaluechange: (value) => { void value; }, label: 'Set image focal point' };",
			'const focalPointComponentProps: ComponentProps<typeof ImageFocalPointControl> = focalPointProps;',
			'declare const operationAction: Snippet;',
			"const operationState: AsyncOperationState = 'success';",
			"const runningOperationProgress: AsyncOperationProgress = { mode: 'indeterminate', label: 'Publish progress' };",
			"const operationProps: AsyncOperationPanelProps = { state: operationState, title: 'Publish', action: operationAction, message: 'Published' };",
			"const runningOperationProps: AsyncOperationPanelProps = { state: 'running', title: 'Publish', action: operationAction, busyLabel: 'Publishing', progress: runningOperationProgress };",
			'const operationComponentProps: ComponentProps<typeof AsyncOperationPanel> = operationProps;',
			'declare const buttonChildren: Snippet;',
			'declare const buttonLeading: Snippet;',
			'declare const buttonTrailing: Snippet;',
			"const buttonVariant: ButtonVariant = 'primary';",
			"const buttonProps: ButtonProps = { children: buttonChildren, leading: buttonLeading, trailing: buttonTrailing, variant: buttonVariant, type: 'button', disabled: false, onclick: (event) => event.currentTarget.focus() };",
			'const buttonComponentProps: ComponentProps<typeof Button> = buttonProps;',
			"const checkboxProps: CheckboxProps = { checked: false, name: 'nodenext-checkbox', value: 'yes', 'aria-label': 'NodeNext checkbox' };",
			'const checkboxComponentProps: ComponentProps<typeof Checkbox> = checkboxProps;',
			"const radioValue: RadioValue = 'packed-radio';",
			"const radioProps: RadioProps = { group: radioValue, value: radioValue, name: 'packed-radio', required: true, 'aria-label': 'Packed radio', 'data-testid': 'packed-radio', onchange: (event) => { void event.currentTarget.checked; }, class: 'packed-radio', style: '--giu-radio-size: 1.25rem' };",
			'const radioComponentProps: ComponentProps<typeof Radio> = radioProps;',
			'declare const iconButtonIcon: Snippet;',
			"const iconButtonProps: IconButtonProps = { label: 'Publish options', icon: iconButtonIcon, variant: buttonVariant, type: 'button', disabled: false, 'aria-expanded': false };",
			'const iconButtonComponentProps: ComponentProps<typeof IconButton> = iconButtonProps;',
			"const fieldLabelProps: FieldLabelProps = { label: 'Email', hint: 'Used for notifications', required: true, optional: false, requiredLabel: 'Required', optionalLabel: 'Optional', hintId: 'email-hint', class: 'field-label', style: '--giu-field-label-row-gap: 0.5rem' };",
			'const fieldLabelComponentProps: ComponentProps<typeof FieldLabel> = fieldLabelProps;',
			"const fieldDescriptionProps: FieldDescriptionProps = { text: 'NodeNext description', id: 'nodenext-description' };",
			'const fieldDescriptionComponentProps: ComponentProps<typeof FieldDescription> = fieldDescriptionProps;',
			"const fieldErrorProps: FieldErrorProps = { text: 'NodeNext error', id: 'nodenext-error', announce: false };",
			'const fieldErrorComponentProps: ComponentProps<typeof FieldError> = fieldErrorProps;',
			'declare const formActionsChildren: Snippet;',
			"const formActionsAlign: FormActionsAlign = 'center';",
			'const formActionsProps: FormActionsProps = { children: formActionsChildren, align: formActionsAlign, wrap: true };',
			'const formActionsComponentProps: ComponentProps<typeof FormActions> = formActionsProps;',
			'declare const pageIntroChildren: Snippet;',
			'const pageIntroProps: PageIntroProps = { children: pageIntroChildren };',
			'const pageIntroComponentProps: ComponentProps<typeof PageIntro> = pageIntroProps;',
			'declare const panelChildren: Snippet;',
			'declare const panelFooter: Snippet;',
			'const panelHeadingLevel: PanelHeadingLevel = 3;',
			"const panelProps: PanelProps = { title: 'Settings', children: panelChildren, footer: panelFooter, headingLevel: panelHeadingLevel };",
			'const panelComponentProps: ComponentProps<typeof Panel> = panelProps;',
			'declare const surfaceChildren: Snippet;',
			"const surfaceProps: SurfaceProps = { children: surfaceChildren, class: 'surface', style: '--giu-surface-padding: 2rem' };",
			'const surfaceComponentProps: ComponentProps<typeof Surface> = surfaceProps;',
			'// @ts-expect-error Panel title is required.',
			"const missingPanelTitle: PanelProps = { children: panelChildren };",
			'// @ts-expect-error Panel children are required.',
			"const missingPanelChildren: PanelProps = { title: 'Settings' };",
			'// @ts-expect-error Surface children are required.',
			'const missingSurfaceChildren: SurfaceProps = {};',
			'// @ts-expect-error Surface does not expose arbitrary div attributes.',
			"const unsupportedSurfaceRole: SurfaceProps = { children: surfaceChildren, role: 'region' };",
			'// @ts-expect-error PanelHeadingLevel is closed.',
			'const invalidPanelHeadingLevel: PanelHeadingLevel = 1;',
			'// @ts-expect-error PageIntro children are required.',
			'const missingPageIntroChildren: PageIntroProps = {};',
			'// @ts-expect-error FormActions children are required.',
			'const missingFormActionsChildren: FormActionsProps = {};',
			'// @ts-expect-error FormActionsAlign is closed.',
			"const invalidFormActionsAlign: FormActionsAlign = 'distributed';",
			'// @ts-expect-error FormActions does not expose arbitrary div attributes.',
			"const unsupportedFormActionsRole: FormActionsProps = { children: formActionsChildren, role: 'group' };",
			'// @ts-expect-error FieldLabel label is required.',
			'const missingFieldLabelLabel: FieldLabelProps = {};',
			'// @ts-expect-error FieldDescription text is required.',
			'const missingFieldDescriptionText: FieldDescriptionProps = {};',
			'// @ts-expect-error FieldError text is required.',
			'const missingFieldErrorText: FieldErrorProps = {};',
			'// @ts-expect-error FieldLabel does not expose control-association attributes.',
			"const unsupportedFieldLabelFor: FieldLabelProps = { label: 'Email', for: 'email' };",
			'// @ts-expect-error ImageAttachmentIntent is closed.',
			"const invalidAttachmentIntent: ImageAttachmentIntent = 'archive';",
			'// @ts-expect-error Required ImageAttachmentControl props are missing.',
			'const missingAttachmentProps: ComponentProps<typeof ImageAttachmentControl> = { value: attachmentState };',
			'// @ts-expect-error ImageFocalPointControl requires an image.',
			"const missingFocalPointImage: ImageFocalPointControlProps = { value: focalPointValue, onvaluechange: () => {}, label: 'Set focal point' };",
			'// @ts-expect-error ImageFocalPointValue requires numeric coordinates.',
			"const invalidFocalPointValue: ImageFocalPointValue = { x: '0.5', y: 0.5 };",
			'// @ts-expect-error Internal helpers are not public root exports.',
			"import { createImageAttachmentState } from 'giadaware-ui-components';",
			'// @ts-expect-error Panel normalization helper is not a public root export.',
			"import { normalizePanelHeadingLevel } from 'giadaware-ui-components';",
			'// @ts-expect-error AsyncOperationPanel progress normalization remains internal.',
			"import { normalizeAsyncOperationProgress } from 'giadaware-ui-components';",
			'// @ts-expect-error ImageFocalPointControl value normalization remains internal.',
			"import { normalizeImageFocalPointValue } from 'giadaware-ui-components';",
			'// @ts-expect-error ImageFocalPointControl pointer mapping remains internal.',
			"import { imageFocalPointFromClientPoint } from 'giadaware-ui-components';",
			'// @ts-expect-error ImageFocalPointControl keyboard movement remains internal.',
			"import { moveImageFocalPointValue } from 'giadaware-ui-components';",
			'',
			'void tone;',
			'void invalidTone;',
			'void FormStatus;',
			'void attachmentProps;',
			'void focalPointComponentProps;',
			'void missingFocalPointImage;',
			'void invalidFocalPointValue;',
			'void runningOperationProgress;',
			'void runningOperationProps;',
			'void operationComponentProps;',
			'void buttonComponentProps;',
			'void checkboxComponentProps;',
			'void radioComponentProps;',
			'void iconButtonComponentProps;',
			'void fieldLabelComponentProps;',
			'void fieldDescriptionComponentProps;',
			'void fieldErrorComponentProps;',
			'void formActionsComponentProps;',
			'void pageIntroComponentProps;',
			'void panelComponentProps;',
			'void surfaceComponentProps;',
			'void missingPanelTitle;',
			'void missingPanelChildren;',
			'void missingSurfaceChildren;',
			'void unsupportedSurfaceRole;',
			'void invalidPanelHeadingLevel;',
			'void missingPageIntroChildren;',
			'void missingFormActionsChildren;',
			'void invalidFormActionsAlign;',
			'void unsupportedFormActionsRole;',
			'void missingFieldLabelLabel;',
			'void missingFieldDescriptionText;',
			'void missingFieldErrorText;',
			'void unsupportedFieldLabelFor;',
			'void invalidAttachmentIntent;',
			'void missingAttachmentProps;',
			'void createImageAttachmentState;',
			'void normalizePanelHeadingLevel;',
			'void normalizeAsyncOperationProgress;',
			'void normalizeImageFocalPointValue;',
			'void imageFocalPointFromClientPoint;',
			'void moveImageFocalPointValue;',
			''
		].join('\n')
	);

	await writeFile(
		join(consumerDirectory, 'tsconfig.nodenext.json'),
		JSON.stringify(
			{
				compilerOptions: {
					module: 'NodeNext',
					moduleResolution: 'NodeNext',
					strict: true,
					skipLibCheck: true,
					noEmit: true
				},
				include: ['nodenext.ts']
			},
			null,
			2
		) + '\n'
	);

	run(
		'npm',
		[
			'install',
			'--ignore-scripts',
			'--no-audit',
			'--no-fund'
		],
		consumerDirectory,
		true
	);

	await writeFile(
		join(consumerDirectory, 'markdown.mjs'),
		[
			"import assert from 'node:assert/strict';",
			"import * as markdown from 'giadaware-ui-components/markdown';",
			"assert.equal(typeof globalThis.document, 'undefined');",
			"assert.deepEqual(Object.keys(markdown), ['markdownToPlainText']);",
			"assert.equal(markdown.markdownToPlainText('## Caffè &amp; **test**'), 'Caffè & test');",
			"assert.equal(markdown.markdownToPlainText('![alt](/image.png)'), 'alt');"
		].join('\n')
	);
	run('node', ['markdown.mjs'], consumerDirectory);
	await appendFile(
		join(consumerDirectory, 'nodenext.ts'),
		[
			'',
			"import { Markdown } from 'giadaware-ui-components';",
			"import { markdownToPlainText } from 'giadaware-ui-components/markdown';",
			"const markdownResult: string = markdownToPlainText('test');",
			"void Markdown; void markdownResult;",
			'// @ts-expect-error The helper accepts only Markdown source.',
			'markdownToPlainText(42);',
			'// @ts-expect-error The root does not expose the Node helper.',
			"import { markdownToPlainText as invalidRootImport } from 'giadaware-ui-components';",
			''
		].join('\n')
	);

	const dependencyTreeResult = run(
		'npm',
		['ls', 'svelte', '--json', '--all'],
		consumerDirectory
	);

	const dependencyTree = JSON.parse(
		dependencyTreeResult.stdout
	);

	const svelteVersions = new Set();

	function collectSvelteVersions(node) {
		const svelte = node?.dependencies?.svelte;

		if (svelte?.version) {
			svelteVersions.add(svelte.version);
		}

		for (
			const dependency of
			Object.values(node?.dependencies ?? {})
		) {
			collectSvelteVersions(dependency);
		}
	}

	collectSvelteVersions(dependencyTree);

	if (svelteVersions.size !== 1) {
		throw new Error(
			`Expected one Svelte version, found: ${
				[...svelteVersions].join(', ') || 'none'
			}`
		);
	}

	console.log(
		`Single Svelte version in consumer tree: ${
			[...svelteVersions][0]
		}`
	);

	run(
		process.execPath,
		['verify-svelte.mjs'],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[
			join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
			'--project',
			join(consumerDirectory, 'tsconfig.nodenext.json')
		],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[
			join(
				consumerDirectory,
				'node_modules',
				'vite',
				'bin',
				'vite.js'
			),
			'build',
			'--config',
			'vite.production-invalid.config.mjs'
		],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[
			join(
				'dist-production-invalid',
				'production-invalid.mjs'
			)
		],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[
			join(
				consumerDirectory,
				'node_modules',
				'vite',
				'bin',
				'vite.js'
			),
			'build',
			'--config',
			'vite.registry.config.mjs'
		],
		consumerDirectory,
		true
	);

	const registryBundle = await readFile(
		join(
			consumerDirectory,
			'dist-registry',
			'registry.mjs'
		),
		'utf8'
	);
	const registryModules = JSON.parse(
		await readFile(
			join(consumerDirectory, 'registry-modules.json'),
			'utf8'
		)
	).map((moduleId) => moduleId.replaceAll('\\', '/'));

	const forbiddenRegistryModules = [
		'/dist/SocialIcon.svelte',
		'/dist/SocialLink.svelte',
		'/dist/social-link.js',
		'/dist/social-icon-runtime.js',
		'/dist/social-icon-paths.js',
		'/dist/social-icons/'
	];

	for (const forbiddenModule of forbiddenRegistryModules) {
		if (
			registryModules.some((moduleId) =>
				moduleId.includes(forbiddenModule)
			)
		) {
			throw new Error(
				`Registry-only chunks unexpectedly include a SocialIcon module: ${forbiddenModule}`
			);
		}
	}

	if (
		!registryModules.some((moduleId) =>
			moduleId.includes('/dist/social-icon.js')
		)
	) {
		throw new Error(
			'Registry-only chunks do not include dist/social-icon.js.'
		);
	}

	const forbiddenRegistryBundleFragments = [
		'M7.0301.084c-1.2768',
		'M9.101 23.691v-7.98',
		'M14.234 10.162 22.977',
		'M12 .297c-6.63',
		'M14 20.408c-.492.308',
		'SocialIcon received the unsupported id',
		'no non-empty ariaLabel',
		'SocialLink requires a non-empty href',
		'is icon-only but has no non-empty label'
	];

	for (const fragment of forbiddenRegistryBundleFragments) {
		if (registryBundle.includes(fragment)) {
			throw new Error(
				`Registry-only bundle unexpectedly contains SocialIcon geometry or runtime code: ${fragment}`
			);
		}
	}

	run(
		process.execPath,
		[join('dist-registry', 'registry.mjs')],
		consumerDirectory,
		true
	);

	console.log(
		'Registry-only Vite SSR tree-shaking passed: chunk modules exclude SocialIcon/SocialLink presentation, geometry and runtime code.'
	);

	run(
		process.execPath,
		[
			join(
				consumerDirectory,
				'node_modules',
				'vite',
				'bin',
				'vite.js'
			),
			'build',
			'--config',
			'vite.config.mjs'
		],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[join('dist-ssr', 'index.mjs')],
		consumerDirectory,
		true
	);

	run(
		process.execPath,
		[
			join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
			'--project',
			join(consumerDirectory, 'tsconfig.json')
		],
		consumerDirectory,
		true
	);

	for (const cssPath of [
		'THIRD_PARTY_NOTICES.md',
		'dist/styles.css',
		'dist/visitor/styles.css',
		'dist/studio/styles.css'
	]) {
		await access(
			join(
				consumerDirectory,
				'node_modules',
				'giadaware-ui-components',
				cssPath
			)
		);
	}

	const sourceCommit = run(
		'git',
		['rev-parse', 'HEAD'],
		root
	).stdout.trim();

	const sourceTreeState =
		run(
			'git',
			[
				'status',
				'--porcelain',
				'--untracked-files=all'
			],
			root
		).stdout.trim() === ''
			? 'clean'
			: 'dirty';

	console.log(
		JSON.stringify(
			{
				sourceCommit,
				sourceTreeState,
				filename: artifact.filename,
				sha256,
				files: paths
			},
			null,
			2
		)
	);

	console.log('Packed artifact verification passed.');
} finally {
	await rm(temporaryRoot, {
		recursive: true,
		force: true
	});
}
