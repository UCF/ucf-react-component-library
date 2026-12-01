/**
 * Every inline primitive's TipTap mark, for a Puck `richtext` field's `tiptap.extensions`.
 *
 * UPSTREAM: a field keeps only the tags its extensions know, so every field that may hold our
 * marks lists all of them, ours and a site's own.
 * SYNC: add each new inline primitive's `hosts/puck/mark.ts`.
 */
import BadgeMark from '@/components/primitives/badge/hosts/puck/mark';

export const MARKS = [ BadgeMark ];
