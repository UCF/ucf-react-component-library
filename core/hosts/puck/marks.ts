/**
 * Every inline primitive's TipTap mark, for a Puck `richtext` field's `tiptap.extensions`, and
 * each one's control for the field's menus.
 *
 * UPSTREAM: a field keeps only the tags its extensions know, so every field that may hold our
 * marks lists all of them, ours and a site's own.
 * SYNC: add each new inline primitive's `hosts/puck/mark.ts` and `menu.tsx`.
 */
import BadgeMark from '@/components/primitives/badge/hosts/puck/mark';
import BadgeMenu from '@/components/primitives/badge/hosts/puck/menu';

export const MARKS = [ BadgeMark ];

export const MARK_MENUS = [ BadgeMenu ];
