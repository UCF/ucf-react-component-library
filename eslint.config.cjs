/**
 * ESLint: the wp-scripts default flat config, plus three local rules.
 */
const wpConfig = require( '@wordpress/scripts/config/eslint.config.cjs' );

module.exports = [
	...wpConfig,
	{
		ignores: [
			'dist/**',
			'temp-release/**',
			'plugins/*/build/**',
			'storybook-static/**',
		],
	},
	{
		// FIX: Safari drops a list's semantics under `list-style: none`; `role="list"` restores them.
		rules: {
			'jsx-a11y/no-redundant-roles': [
				'error',
				{ ul: [ 'list' ], ol: [ 'list' ] },
			],
		},
	},
	{
		// WHY: command-line scripts whose job is to print. Nothing in scripts/ ships.
		files: [ 'scripts/**' ],
		rules: { 'no-console': 'off' },
	},
];
