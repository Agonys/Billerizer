// Import rules from CONVENTIONS.md. A feature is any folder in src/ not listed here.
const SHARED = '^src/(common|database|openapi)/';
const FEATURE = '^src/([^/]+)/';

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
      name: 'feature-internals',
      comment: "Use another feature's service, module or DTOs only.",
      severity: 'error',
      from: { path: FEATURE, pathNot: SHARED },
      to: {
        path: FEATURE,
        pathNot: [SHARED, '^src/$1/', '\\.(service|module|dto)\\.ts$'],
      },
    },
    {
      name: 'shared-stays-shared',
      comment: 'common/ and database/ must not depend on a feature.',
      severity: 'error',
      from: { path: '^src/(common|database)/' },
      to: { path: FEATURE, pathNot: '^src/(common|database)/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
  },
};
