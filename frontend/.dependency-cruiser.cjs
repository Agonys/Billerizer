// Import rules from CONVENTIONS.md: imports go one way, shared → features → routes.

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-cycles',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'shared-stays-shared',
      comment: 'shared/ must not depend on a feature or a route.',
      severity: 'error',
      from: { path: '^src/lib/shared/' },
      to: { path: '^src/(lib/features|routes)/' },
    },
    {
      name: 'features-below-routes',
      severity: 'error',
      from: { path: '^src/lib/features/' },
      to: { path: '^src/routes/' },
    },
    {
      name: 'features-apart',
      comment: 'A feature never imports another one: combine them in a route.',
      severity: 'error',
      from: { path: '^src/lib/features/([^/]+)/' },
      to: { path: '^src/lib/features/', pathNot: '^src/lib/features/$1/' },
    },
    {
      // Without this, an import the checker cannot follow would pass every rule.
      name: 'resolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true, pathNot: '^\\$app/|^\\./\\$types' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['svelte', 'import', 'types', 'default'],
      extensions: ['.ts', '.js', '.svelte'],
    },
  },
};
