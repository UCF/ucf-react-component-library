/**
 * Step 5 · content · reading a component's parts and presets, for the hosts and React sites:
 * a preset found by name, and its parts with their part kind and class looked up.
 *
 * What a part and a preset are is in types.ts. core/testing/suites/presets.test.tsx checks each
 * preset reaches WordPress whole.
 */

import type {
	AnyNodeOf,
	NodeOf,
	PartDefinition,
	PartDefinitions,
	PartOf,
	ResolvedNode,
	ResolvedPart,
} from './types.ts';

// ── Presets ────────────────────────────────────────────────────────────────────────────────────

/**
 * A preset by its name, or an error listing the names there are.
 *
 * @param presets A component's presets.
 * @param name    A preset's name.
 */
export function findPreset< SomePreset extends { name: string } >(
	presets: readonly SomePreset[],
	name: string
): SomePreset {
	const preset = presets.find( ( item ) => item.name === name );
	if ( ! preset ) {
		throw new Error(
			`There is no preset "${ name }". There are: ${ presets
				.map( ( item ) => item.name )
				.join( ', ' ) }.`
		);
	}
	return preset;
}

// ── Parts ──────────────────────────────────────────────────────────────────────────────────────

/**
 * A tree with each part's kind and class looked up, for each host's parts-to-* file.
 *
 * @param partDefinitions A component's PARTS.
 * @param nodes           A preset's parts, and the Columns around them.
 */
export function resolveParts< Parts extends PartDefinitions >(
	partDefinitions: Parts,
	nodes: readonly NodeOf< PartOf< Parts > >[]
): ResolvedNode[] {
	return nodes.map( ( node ) => resolveNode( partDefinitions, node ) );
}

/**
 * One node of a tree, resolved: a part, or a Columns or Column with its children.
 *
 * @param partDefinitions A component's PARTS.
 * @param node            A node.
 */
function resolveNode(
	partDefinitions: PartDefinitions,
	node: AnyNodeOf< { part: string } >
): ResolvedNode {
	if ( 'block' in node ) {
		return {
			...node,
			children: node.children.map( ( child ) =>
				resolveNode( partDefinitions, child )
			),
		} as unknown as ResolvedNode;
	}
	const { part, ...content } = node;
	const definition = partDefinitions[ part ] as PartDefinition;
	// UPSTREAM: TypeScript can't follow a look's kind to its content through the table.
	return {
		part,
		kind: definition.kind,
		className: definition.className ?? '',
		...content,
	} as unknown as ResolvedPart;
}

/**
 * Every part in a tree, in order, at any depth.
 *
 * @param nodes A tree.
 */
export function partsIn< Leaf extends { part: string } >(
	nodes: readonly AnyNodeOf< Leaf >[]
): Leaf[] {
	return nodes.flatMap( ( node ): Leaf[] =>
		'block' in node
			? partsIn< Leaf >( node.children as readonly AnyNodeOf< Leaf >[] )
			: [ node ]
	);
}

/**
 * The end of a switch over every kind. WHY: a new kind no case handles is then a type error.
 *
 * @param part A part no case handled.
 */
export function unhandledPart( part: never ): never {
	throw new Error( `No case for the part ${ JSON.stringify( part ) }.` );
}
