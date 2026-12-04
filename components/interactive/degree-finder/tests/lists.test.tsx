/** CONTEXT: the Degree Finder's lists of chips and results. */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { SAMPLE_DEGREES, SAMPLE_INTERESTS } from '../sample-data.ts';
import InterestStep from '../steps/InterestStep.tsx';
import ResultsStep from '../steps/ResultsStep.tsx';

const INTERESTS = [ ...( SAMPLE_INTERESTS.bachelor ?? [] ) ];
const DEGREES = [ ...( SAMPLE_DEGREES[ 'bachelor/biology-general' ] ?? [] ) ];

// FIX: Safari drops a list's semantics under `list-style: none`; the role restores them.
describe( 'Degree Finder lists', () => {
	it( 'marks the chosen interests as a list', () => {
		const html = renderToStaticMarkup(
			<InterestStep
				request={ {
					status: 'success',
					data: INTERESTS,
					error: null,
					retry: () => {},
				} }
				selected={ INTERESTS.slice( 0, 1 ) }
				onChange={ () => {} }
			/>
		);
		expect( html ).toMatch(
			/<ul class="ucf-c-degree-finder__chips"[^>]* role="list"/
		);
	} );

	it( 'marks the results as a list', () => {
		const html = renderToStaticMarkup(
			<ResultsStep
				request={ {
					status: 'success',
					data: DEGREES,
					error: null,
					retry: () => {},
				} }
			/>
		);
		expect( html ).toContain(
			'<ul class="ucf-c-degree-finder__degree-list" role="list">'
		);
	} );
} );
