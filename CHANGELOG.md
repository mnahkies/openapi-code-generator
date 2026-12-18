# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [0.27.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.26.0...v0.27.0) (2026-12-17)

### ⚠ BREAKING CHANGES

- protocol now required in remote spec request headers,
  as it is now a strict string prefix match.

### Features

- generate Fetch requests for OpenAPI 3.2 QUERY operations ([05ac3ee](https://github.com/mnahkies/openapi-code-generator/commit/05ac3eee13f25516b80a5f6baf8d53fc0bf6e32e))
- server templates support http QUERY method ([#606](https://github.com/mnahkies/openapi-code-generator/issues/606)) ([1ae72ab](https://github.com/mnahkies/openapi-code-generator/commit/1ae72ab71e6b19fcae7d0bb91ec02e8b53f565dc))
- use hyperjump/json-schema for validating input documents ([#514](https://github.com/mnahkies/openapi-code-generator/issues/514)) ([d473cf4](https://github.com/mnahkies/openapi-code-generator/commit/d473cf4480b21596e77695d1f91c5ab427a4075a))

### Bug Fixes

- adjust headers type for @types/node ^24/^26 compatibility ([#486](https://github.com/mnahkies/openapi-code-generator/issues/486)) ([4cd726d](https://github.com/mnahkies/openapi-code-generator/commit/4cd726d0e8eb96fd344a00614f9b812beaf7cf94)), references [#487](https://github.com/mnahkies/openapi-code-generator/issues/487)
- better handling of null schemas ([#611](https://github.com/mnahkies/openapi-code-generator/issues/611)) ([a58da4f](https://github.com/mnahkies/openapi-code-generator/commit/a58da4f4cc5a2aef15a46b1d29f8c499f73fe8c5)), references [#579](https://github.com/mnahkies/openapi-code-generator/issues/579)
- documentation site playground ([#601](https://github.com/mnahkies/openapi-code-generator/issues/601)) ([764b713](https://github.com/mnahkies/openapi-code-generator/commit/764b713fb805031c64d508723363fde13d6e5d56))
- floating version ([e7c3fe9](https://github.com/mnahkies/openapi-code-generator/commit/e7c3fe90e195afb24a891848dd4eeda6c057a896))
- normalize const/single-value enums to IRModelConst ([#531](https://github.com/mnahkies/openapi-code-generator/issues/531)) ([9dd3485](https://github.com/mnahkies/openapi-code-generator/commit/9dd3485d0b1d3cb5a51815b45778ea65297b3183)), closes [#529](https://github.com/mnahkies/openapi-code-generator/issues/529)
- recursive allOf oneOf ([#608](https://github.com/mnahkies/openapi-code-generator/issues/608)) ([7a73dee](https://github.com/mnahkies/openapi-code-generator/commit/7a73dee08cf70411ce802e17c1e61ebacc22aa88))
- reject unsupported OpenAPI additionalOperations before generation ([8e20c9f](https://github.com/mnahkies/openapi-code-generator/commit/8e20c9ff3b0a9272663c4d52a9631b59ce8c3fd5))
- require substring uri match for --remote-spec-request-headers ([#613](https://github.com/mnahkies/openapi-code-generator/issues/613)) ([733fa32](https://github.com/mnahkies/openapi-code-generator/commit/733fa329f2978124459c38f599b59cf7244f1e8e))
- slop ([f53e3f7](https://github.com/mnahkies/openapi-code-generator/commit/f53e3f76c89ac08378217d9abf2e3a18d7b7b600))
- stop package discovery at Windows filesystem roots ([2b7701d](https://github.com/mnahkies/openapi-code-generator/commit/2b7701da76388f8b4daa682fe87d31479d07f6ba))
- test suite compatible with windows hosts ([089b41a](https://github.com/mnahkies/openapi-code-generator/commit/089b41a213d25cb36bd8e1a1674fa38606128978))
- update dependencies and resolve axios 1.19 type regression ([#530](https://github.com/mnahkies/openapi-code-generator/issues/530)) ([61c95e4](https://github.com/mnahkies/openapi-code-generator/commit/61c95e44cc41a0115b5f46cf79251fdec59cac27))
- use corepack, drop lint staged ([#490](https://github.com/mnahkies/openapi-code-generator/issues/490)) ([585910f](https://github.com/mnahkies/openapi-code-generator/commit/585910fa904ddfaa362962cabbf4c5a6dd50dd4b))
- use github api openapi 3.1, hackaround issues with it ([#614](https://github.com/mnahkies/openapi-code-generator/issues/614)) ([d293ad2](https://github.com/mnahkies/openapi-code-generator/commit/d293ad2ada7b2eaba067c0777d187c8f64b8001d))

# [0.26.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.25.0...v0.26.0) (2026-06-13)

### Bug Fixes

- windows path issues ([#482](https://github.com/mnahkies/openapi-code-generator/issues/482)) ([1b29327](https://github.com/mnahkies/openapi-code-generator/commit/1b29327cf80e71563d711e8abed7dd1e90f1cf14)), closes [#481](https://github.com/mnahkies/openapi-code-generator/issues/481) [#479](https://github.com/mnahkies/openapi-code-generator/issues/479)

### Features

- use pnpm stage publish ([#483](https://github.com/mnahkies/openapi-code-generator/issues/483)) ([947eff5](https://github.com/mnahkies/openapi-code-generator/commit/947eff5d009a859202aac1a74dbd26daacd21756))

# [0.25.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.24.0...v0.25.0) (2026-05-31)

### Bug Fixes

- use bin shim ([#477](https://github.com/mnahkies/openapi-code-generator/issues/477)) ([b89288d](https://github.com/mnahkies/openapi-code-generator/commit/b89288df307ef23c7092ae46080b47250794da5a))
- use pnpm run / exec, update release notes, lint ([#476](https://github.com/mnahkies/openapi-code-generator/issues/476)) ([571cea2](https://github.com/mnahkies/openapi-code-generator/commit/571cea2a76fcb8ff870ca68e19d4d2c2aa41b131))

### Features

- discriminated unions ([#436](https://github.com/mnahkies/openapi-code-generator/issues/436)) ([0bb67f6](https://github.com/mnahkies/openapi-code-generator/commit/0bb67f66dc18d91cf892413a1432f46c33cb0453))

# [0.24.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.23.0...v0.24.0) (2026-05-27)

### Bug Fixes

- axios client respects the defaultTimeout ([#463](https://github.com/mnahkies/openapi-code-generator/issues/463)) ([d0e8945](https://github.com/mnahkies/openapi-code-generator/commit/d0e89459bea8e471f11c48e098b0cbe380553aee))
- extranous runtime deps bundled ([#471](https://github.com/mnahkies/openapi-code-generator/issues/471)) ([4ca6a09](https://github.com/mnahkies/openapi-code-generator/commit/4ca6a09f6f21a6a27a57118f9693e9750dab4752))

### Features

- support format: date / time ([#467](https://github.com/mnahkies/openapi-code-generator/issues/467)) ([e7eb164](https://github.com/mnahkies/openapi-code-generator/commit/e7eb164ebead56e9e7c26111213f319e933f95a0))
- zod v4 uses spread / extend ([#468](https://github.com/mnahkies/openapi-code-generator/issues/468)) ([1b551f5](https://github.com/mnahkies/openapi-code-generator/commit/1b551f52db307df44898a979518ac5721333d2d8))

# [0.23.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.22.0...v0.23.0) (2026-05-09)

### Bug Fixes

- clean works when already clean ([#460](https://github.com/mnahkies/openapi-code-generator/issues/460)) ([8c18a69](https://github.com/mnahkies/openapi-code-generator/commit/8c18a69534ffa0c6d0413550ac43c827bbf07505))
- correctly output Record<string, unknown> when irrelevant properties present ([#402](https://github.com/mnahkies/openapi-code-generator/issues/402)) ([7c4bacb](https://github.com/mnahkies/openapi-code-generator/commit/7c4bacba9165524111e8c1e6f4128a920e12bf1e))
- devDependency not dependency ([#457](https://github.com/mnahkies/openapi-code-generator/issues/457)) ([87991f2](https://github.com/mnahkies/openapi-code-generator/commit/87991f2491994320398774da0f33b7dc80cf2bde))
- drop broken readOnly modifier support ([#409](https://github.com/mnahkies/openapi-code-generator/issues/409)) ([d93d4d3](https://github.com/mnahkies/openapi-code-generator/commit/d93d4d35789a8e9f71dfe8047ed3f80be6e83975))
- **fetch:** type narrowing with default response types ([#443](https://github.com/mnahkies/openapi-code-generator/issues/443)) ([e22f3b0](https://github.com/mnahkies/openapi-code-generator/commit/e22f3b00bcb5c5d303a9bb8eb138e26372791ca0)), closes [#439](https://github.com/mnahkies/openapi-code-generator/issues/439) [#444](https://github.com/mnahkies/openapi-code-generator/issues/444)
- handle boolean exclusiveMaximum / exclusiveMinimum ([#386](https://github.com/mnahkies/openapi-code-generator/issues/386)) ([c5f7ef7](https://github.com/mnahkies/openapi-code-generator/commit/c5f7ef78f05a97959051db4595d920c775ff6456))
- handle missing type when enum is defined ([#407](https://github.com/mnahkies/openapi-code-generator/issues/407)) ([3dcc463](https://github.com/mnahkies/openapi-code-generator/commit/3dcc46327b190b4b4bdd06f1dd814e3f283b60d6))
- improve handling of allOf / anyOf / oneOf ([#410](https://github.com/mnahkies/openapi-code-generator/issues/410)) ([8c7de1f](https://github.com/mnahkies/openapi-code-generator/commit/8c7de1fc06d25b3c463d354f3170ecc87ef5fcd8))
- logger disables color based on NO_COLOR / etc ([#414](https://github.com/mnahkies/openapi-code-generator/issues/414)) ([a7f9090](https://github.com/mnahkies/openapi-code-generator/commit/a7f9090b1de5ce7525b9abcf01a89331670bbd1b))
- make custom jest reporter more agent friendly ([#411](https://github.com/mnahkies/openapi-code-generator/issues/411)) ([c67bcc8](https://github.com/mnahkies/openapi-code-generator/commit/c67bcc856a4e2a4a524f3f3cb34e7f546e1f1121))
- only package dist/esm, dist/cjs ([#453](https://github.com/mnahkies/openapi-code-generator/issues/453)) ([66e9be5](https://github.com/mnahkies/openapi-code-generator/commit/66e9be5a28c8bed5b6932d59be3602c4f7ebe85a))
- patch axios temporarily / bump version ([#427](https://github.com/mnahkies/openapi-code-generator/issues/427)) ([05928e3](https://github.com/mnahkies/openapi-code-generator/commit/05928e3b7a68c321b260858d6a079faab54eb13f))
- remove an instance of double normalization ([#391](https://github.com/mnahkies/openapi-code-generator/issues/391)) ([5fefbcc](https://github.com/mnahkies/openapi-code-generator/commit/5fefbcca6e223166d014be8e370effd490daba7e)), closes [#386](https://github.com/mnahkies/openapi-code-generator/issues/386)
- remove import 'joi' from bundle ([#458](https://github.com/mnahkies/openapi-code-generator/issues/458)) ([156bec8](https://github.com/mnahkies/openapi-code-generator/commit/156bec8e4b9fa2bf96b1b6b9b91a9ebdec5527a8))
- remove request body indirection ([#399](https://github.com/mnahkies/openapi-code-generator/issues/399)) ([6c12d63](https://github.com/mnahkies/openapi-code-generator/commit/6c12d63be7c2e971d599c4a5e09cd51b897ab17f)), closes [#398](https://github.com/mnahkies/openapi-code-generator/issues/398)
- required peer dependencies ([#459](https://github.com/mnahkies/openapi-code-generator/issues/459)) ([2ebc911](https://github.com/mnahkies/openapi-code-generator/commit/2ebc9113ad81439c725eb734a0af02477bc4c4f7))
- tsconfig loading when no compilerOptions ([#382](https://github.com/mnahkies/openapi-code-generator/issues/382)) ([cac042e](https://github.com/mnahkies/openapi-code-generator/commit/cac042e204cd0a167bf9270955e99429b48a40f8))
- use global symbol for SkipResponse ([#455](https://github.com/mnahkies/openapi-code-generator/issues/455)) ([05f4e6e](https://github.com/mnahkies/openapi-code-generator/commit/05f4e6e9206c7a89ac7d0f3687e6b8a6de2df888))
- use schema types rather than ir ([#390](https://github.com/mnahkies/openapi-code-generator/issues/390)) ([43cfe2b](https://github.com/mnahkies/openapi-code-generator/commit/43cfe2ba7111302c0864203323de7bf132d5dd84)), closes [#386](https://github.com/mnahkies/openapi-code-generator/issues/386)

- refactor!: move more response processing into runtime package (#405) ([b47bb5a](https://github.com/mnahkies/openapi-code-generator/commit/b47bb5a0b157f8e7bc8c745c5d481f4c7e6c0c93)), closes [#405](https://github.com/mnahkies/openapi-code-generator/issues/405)
- feat!: introduce a new common runtime (#401) ([1306741](https://github.com/mnahkies/openapi-code-generator/commit/13067416c6882375cc72f5af21dd18c7f950259b)), closes [#401](https://github.com/mnahkies/openapi-code-generator/issues/401) [#381](https://github.com/mnahkies/openapi-code-generator/issues/381)
- feat!: move virtual schemas (#398) ([f2d6b8a](https://github.com/mnahkies/openapi-code-generator/commit/f2d6b8abd4ddb0965dd665bd29d51fd67f6be29b)), closes [#398](https://github.com/mnahkies/openapi-code-generator/issues/398)

### Features

- adopt tsdown for cli package, inline the typescript-common-runtime ([#456](https://github.com/mnahkies/openapi-code-generator/issues/456)) ([a4ca411](https://github.com/mnahkies/openapi-code-generator/commit/a4ca411802ca8f805b3edb639a55c69acebb9b23))
- bundle esm + cjs variants of runtime packages using tsdown ([#452](https://github.com/mnahkies/openapi-code-generator/issues/452)) ([7a6dc89](https://github.com/mnahkies/openapi-code-generator/commit/7a6dc8966638565fa8a67d482ffd791054647c70))
- enable publint and attw ([#454](https://github.com/mnahkies/openapi-code-generator/issues/454)) ([4b24679](https://github.com/mnahkies/openapi-code-generator/commit/4b24679e69ee2d5555419549ec00f399c53d8e78))
- improve Record / additionalProperties handling ([#408](https://github.com/mnahkies/openapi-code-generator/issues/408)) ([85cf790](https://github.com/mnahkies/openapi-code-generator/commit/85cf7906f3285ba3c0a97de8013a058f60b975a0))
- support application/octet-stream (Blob) req/res bodies ([#359](https://github.com/mnahkies/openapi-code-generator/issues/359)) ([b043ead](https://github.com/mnahkies/openapi-code-generator/commit/b043eadd4893a6aa782a33fca84aaa64c5189e78))
- use tsgo for most integration test builds ([#451](https://github.com/mnahkies/openapi-code-generator/issues/451)) ([b2ad05e](https://github.com/mnahkies/openapi-code-generator/commit/b2ad05e91796dd15e25251d6bec48281b46a41e3))

### BREAKING CHANGES

- `Response` exported from the runtime packages is now
  exported as `Res`, regenerating should adjust
- deprecated exports removed, regenerate using the latest
  cli to avoid issues
- generated names of some output types/schemas have
  changed, sorry

# [0.22.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.22.0-alpha.0...v0.22.0) (2025-11-02)

**Note:** Version bump only for package openapi-code-generator-root

# [0.22.0-alpha.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.21.1...v0.22.0-alpha.0) (2025-10-26)

### Bug Fixes

- avoid lerna reformatting lockfile ([#379](https://github.com/mnahkies/openapi-code-generator/issues/379)) ([252ca7a](https://github.com/mnahkies/openapi-code-generator/commit/252ca7ae9e0cd63dc92ea5864da3e976377ade2d))
- consistently use json5 ([#376](https://github.com/mnahkies/openapi-code-generator/issues/376)) ([84759e1](https://github.com/mnahkies/openapi-code-generator/commit/84759e1ea2c42f031318a79758346253edc47cde))
- integration tests pass with joi schema builder ([#368](https://github.com/mnahkies/openapi-code-generator/issues/368)) ([d474e1f](https://github.com/mnahkies/openapi-code-generator/commit/d474e1f464aa45dfc24b81272aa9ce53ebde39e5)), closes [#349](https://github.com/mnahkies/openapi-code-generator/issues/349)
- replace markdown-toc with remark-toc ([#377](https://github.com/mnahkies/openapi-code-generator/issues/377)) ([e10ae1d](https://github.com/mnahkies/openapi-code-generator/commit/e10ae1dcebfea5615fc309c755e579c227a6044d))
- use import type when possible ([#374](https://github.com/mnahkies/openapi-code-generator/issues/374)) ([f50f3d9](https://github.com/mnahkies/openapi-code-generator/commit/f50f3d92220df3cf8667be15eb9776c4c6daad2e))
- use nodejs built-in sourcemap support ([#370](https://github.com/mnahkies/openapi-code-generator/issues/370)) ([a2b3b5e](https://github.com/mnahkies/openapi-code-generator/commit/a2b3b5ee6792f1c4a8ce4493b36e4416ae7465ca))

- feat!: support both zod v3 and zod v4 (#366) ([f7e374f](https://github.com/mnahkies/openapi-code-generator/commit/f7e374fd3c5193e57e71caf5aa6b51b6558ed1f0)), closes [#366](https://github.com/mnahkies/openapi-code-generator/issues/366)

### Features

- adopt trusted publishers ([#378](https://github.com/mnahkies/openapi-code-generator/issues/378)) ([8c93ded](https://github.com/mnahkies/openapi-code-generator/commit/8c93ded8bdecd10ecdb5b620d640d88396cadd02))
- set minimumReleaseAge of 7 days ([#363](https://github.com/mnahkies/openapi-code-generator/issues/363)) ([e82ba0a](https://github.com/mnahkies/openapi-code-generator/commit/e82ba0ab56495463f19c0a2dc00529f12087ef69))
- support esm projects ([#375](https://github.com/mnahkies/openapi-code-generator/issues/375)) ([2524aa0](https://github.com/mnahkies/openapi-code-generator/commit/2524aa09b262ed871f8b7b6838b273f5dd2eae8b))

### BREAKING CHANGES

- default schema builder now `zod-v4`, pass `zod-v3` to
  continue using `zod@^3`

## [0.21.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.21.0...v0.21.1) (2025-08-13)

### Bug Fixes

- add @jest/reporters ([#362](https://github.com/mnahkies/openapi-code-generator/issues/362)) ([7e10386](https://github.com/mnahkies/openapi-code-generator/commit/7e10386c79205ac3c823db834b0c9f4764bd3e2d))
- coercion of null default values for string schemas ([#360](https://github.com/mnahkies/openapi-code-generator/issues/360)) ([6a4b1ad](https://github.com/mnahkies/openapi-code-generator/commit/6a4b1ad7c5535ed92e200227cb2f8f141d1e89dd))
- joi supports string values with null default ([#361](https://github.com/mnahkies/openapi-code-generator/issues/361)) ([a0c3762](https://github.com/mnahkies/openapi-code-generator/commit/a0c3762aaad3a34d69589d3b78093129056cd46a))

# [0.21.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.20.1...v0.21.0) (2025-07-26)

### Bug Fixes

- adjust typing to reflect that boolean request headers are supported ([#339](https://github.com/mnahkies/openapi-code-generator/issues/339)) ([17524a5](https://github.com/mnahkies/openapi-code-generator/commit/17524a5afd9dbce6d68c36057ec846b7c6b22bcc))
- check validator works ([#354](https://github.com/mnahkies/openapi-code-generator/issues/354)) ([28ad4e9](https://github.com/mnahkies/openapi-code-generator/commit/28ad4e9afb93d3a24819995066af1d407804d291))
- **ci:** adjust workflow permissions ([#340](https://github.com/mnahkies/openapi-code-generator/issues/340)) ([5ad9298](https://github.com/mnahkies/openapi-code-generator/commit/5ad9298d9a2c7c491f5724af89e0abb684c034f5))
- filter invalid request bodies ([#348](https://github.com/mnahkies/openapi-code-generator/issues/348)) ([39b5e3c](https://github.com/mnahkies/openapi-code-generator/commit/39b5e3c86cb31c495ea7fe136b9019be832bd69a))
- improve request body / content-type handling ([#349](https://github.com/mnahkies/openapi-code-generator/issues/349)) ([7808634](https://github.com/mnahkies/openapi-code-generator/commit/7808634b0579a30bc52b4f9887cf34eebdb0aae8))
- partial koa-body middlware options ([#346](https://github.com/mnahkies/openapi-code-generator/issues/346)) ([1dd0636](https://github.com/mnahkies/openapi-code-generator/commit/1dd063622da2f82874044b1c5765891995c1d7c1)), closes [/github.com/koajs/koa-body/blob/master/src/index.ts#L23](https://github.com//github.com/koajs/koa-body/blob/master/src/index.ts/issues/L23)
- serialize scim json bodies ([#355](https://github.com/mnahkies/openapi-code-generator/issues/355)) ([619b014](https://github.com/mnahkies/openapi-code-generator/commit/619b014d617e281b9e57247d7c9394d4d7ea0ca2))

### Features

- allow mandatory server variables ([#341](https://github.com/mnahkies/openapi-code-generator/issues/341)) ([83673d8](https://github.com/mnahkies/openapi-code-generator/commit/83673d88478c14dd7816293cdf4d22239c584b42))
- boolean schemas support enum ([#351](https://github.com/mnahkies/openapi-code-generator/issues/351)) ([46fea1e](https://github.com/mnahkies/openapi-code-generator/commit/46fea1ea9a64307fa2522d5bd2940e613b017b24))
- read formatter config ([#343](https://github.com/mnahkies/openapi-code-generator/issues/343)) ([1d09da2](https://github.com/mnahkies/openapi-code-generator/commit/1d09da2d12bb25942d0fb9ec50126a1db53caa81))
- support application/x-www-form-urlencoded request bodies ([#352](https://github.com/mnahkies/openapi-code-generator/issues/352)) ([0aecf2a](https://github.com/mnahkies/openapi-code-generator/commit/0aecf2adc436c5e342cc9cc47ee47aa84dd9314b))
- support text/plain request bodies ([#350](https://github.com/mnahkies/openapi-code-generator/issues/350)) ([eba568f](https://github.com/mnahkies/openapi-code-generator/commit/eba568fbb694de40c374a06f7feefa15f6d6e7a9))

### BREAKING CHANGES

- `typescript-express` `ServerConfig['body']` shape
  changed to accommodate configuring multiple body parsers

## [0.20.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.20.0...v0.20.1) (2025-05-31)

### Bug Fixes

- array schema output order ([#329](https://github.com/mnahkies/openapi-code-generator/issues/329)) ([07fcbe7](https://github.com/mnahkies/openapi-code-generator/commit/07fcbe7c1d54aef801f64e9ab639bd2af71d6b64))
- bump engines ([#337](https://github.com/mnahkies/openapi-code-generator/issues/337)) ([1135271](https://github.com/mnahkies/openapi-code-generator/commit/1135271298b77f6ad6e5a8f31501f13a8ddb56bd)), closes [#332](https://github.com/mnahkies/openapi-code-generator/issues/332)
- error if route placeholder present without matching path parameter ([#331](https://github.com/mnahkies/openapi-code-generator/issues/331)) ([c4ad101](https://github.com/mnahkies/openapi-code-generator/commit/c4ad101f2088450ed124bff492dd9b7b6de472a8)), closes [#330](https://github.com/mnahkies/openapi-code-generator/issues/330)
- fetch proxy compatible with node 24 ([#333](https://github.com/mnahkies/openapi-code-generator/issues/333)) ([40acade](https://github.com/mnahkies/openapi-code-generator/commit/40acade7b284ca96e4e6c8c07ceddd3117721b90))

# [0.20.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.19.2...v0.20.0) (2025-05-05)

### Bug Fixes

- clean tsconfig.tsbuildinfo ([#327](https://github.com/mnahkies/openapi-code-generator/issues/327)) ([a64f9e3](https://github.com/mnahkies/openapi-code-generator/commit/a64f9e3a31a9e981a13594c9aecb27109aca9a3c))
- don't export aliases if name is ApiClient ([#319](https://github.com/mnahkies/openapi-code-generator/issues/319)) ([f30606c](https://github.com/mnahkies/openapi-code-generator/commit/f30606cec9da9eb37f4b39375632c17ee153e614))
- parametrize responder generation ([#325](https://github.com/mnahkies/openapi-code-generator/issues/325)) ([eaf41af](https://github.com/mnahkies/openapi-code-generator/commit/eaf41affdd5973e003132bc05ea994367948b0b4))
- wrap response validation errors when using joi ([#323](https://github.com/mnahkies/openapi-code-generator/issues/323)) ([add7434](https://github.com/mnahkies/openapi-code-generator/commit/add7434d1494e8f9de525ffe2ae5db6462f2200e))

### Features

- improve escape hatches ([#326](https://github.com/mnahkies/openapi-code-generator/issues/326)) ([f529387](https://github.com/mnahkies/openapi-code-generator/commit/f529387de7c7d4bcdf4e96307126d83e2ef5dcaf))
- typescript-express server template ([#324](https://github.com/mnahkies/openapi-code-generator/issues/324)) ([af9a1e7](https://github.com/mnahkies/openapi-code-generator/commit/af9a1e729782eceff05dee008f5a8719bc835e5c)), closes [#152](https://github.com/mnahkies/openapi-code-generator/issues/152) [#316](https://github.com/mnahkies/openapi-code-generator/issues/316)

## [0.19.2](https://github.com/mnahkies/openapi-code-generator/compare/v0.19.1...v0.19.2) (2025-04-19)

### Bug Fixes

- dynamically require prettier ([#314](https://github.com/mnahkies/openapi-code-generator/issues/314)) ([4005711](https://github.com/mnahkies/openapi-code-generator/commit/4005711790d8d4f3c83296ed844dda17a188117a))

## [0.19.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.19.0...v0.19.1) (2025-04-18)

### Bug Fixes

- revert typespec ([#313](https://github.com/mnahkies/openapi-code-generator/issues/313)) ([b457c34](https://github.com/mnahkies/openapi-code-generator/commit/b457c34c1d2903c518416bdad24d6e25e830ad77))

# [0.19.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.18.0...v0.19.0) (2025-04-18)

### Bug Fixes

- joi array query params ([#309](https://github.com/mnahkies/openapi-code-generator/issues/309)) ([aba104e](https://github.com/mnahkies/openapi-code-generator/commit/aba104e484f463b180a9939d00ccddb55c1848aa))
- paths to openapi specifications ([#307](https://github.com/mnahkies/openapi-code-generator/issues/307)) ([0a0f623](https://github.com/mnahkies/openapi-code-generator/commit/0a0f62300179ce9f4096f1433742788ba27be8a5))
- typescript is a production dependency ([#299](https://github.com/mnahkies/openapi-code-generator/issues/299)) ([c7a0cbd](https://github.com/mnahkies/openapi-code-generator/commit/c7a0cbd4203df9692311dc76ad3394efba0a074c)), closes [/github.com/mnahkies/openapi-code-generator/blob/d0d73fa8feeaa1e8883f9825598fba022f9a77a1/packages/openapi-code-generator/src/core/loaders/tsconfig.loader.ts#L25](https://github.com//github.com/mnahkies/openapi-code-generator/blob/d0d73fa8feeaa1e8883f9825598fba022f9a77a1/packages/openapi-code-generator/src/core/loaders/tsconfig.loader.ts/issues/L25)

### Features

- add an interactive playground to the documentation site ([#216](https://github.com/mnahkies/openapi-code-generator/issues/216)) ([d0d73fa](https://github.com/mnahkies/openapi-code-generator/commit/d0d73fa8feeaa1e8883f9825598fba022f9a77a1))
- **docs:** upgrade to nextra 4 ([#301](https://github.com/mnahkies/openapi-code-generator/issues/301)) ([ccdef1e](https://github.com/mnahkies/openapi-code-generator/commit/ccdef1e8811bc0c634870e91a6fe05a9d23bc817))

# [0.18.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.17.0...v0.18.0) (2024-12-22)

### Bug Fixes

- **client-sdks:** handle 204 empty responses with runtime validation ([#288](https://github.com/mnahkies/openapi-code-generator/issues/288)) ([d3be20e](https://github.com/mnahkies/openapi-code-generator/commit/d3be20ed487c74e506caf8e8e89e5188e0e619d9)), closes [#285](https://github.com/mnahkies/openapi-code-generator/issues/285)
- intersected union schemas ([#283](https://github.com/mnahkies/openapi-code-generator/issues/283)) ([2a610c5](https://github.com/mnahkies/openapi-code-generator/commit/2a610c51cd32bafeab86af24519bf640a61c1572)), closes [#282](https://github.com/mnahkies/openapi-code-generator/issues/282)
- **typescript-fetch:** runtime validation works ([#287](https://github.com/mnahkies/openapi-code-generator/issues/287)) ([cead53a](https://github.com/mnahkies/openapi-code-generator/commit/cead53a25272764b012925115d247eb5cd619d49)), closes [#286](https://github.com/mnahkies/openapi-code-generator/issues/286)

- fix(joi)!: switch from @hapi/joi to joi (#284) ([6693e1d](https://github.com/mnahkies/openapi-code-generator/commit/6693e1de7b635bf99b3b41a1f41f66932697d416)), closes [#284](https://github.com/mnahkies/openapi-code-generator/issues/284)
- fix(typescript-axios)!: remove unused exports (#281) ([7b34fd4](https://github.com/mnahkies/openapi-code-generator/commit/7b34fd4bf337ae75aeb07ce5416805ea96fd6d99)), closes [#281](https://github.com/mnahkies/openapi-code-generator/issues/281)
- feat(typescript-fetch)!: simplify response types (#280) ([4340caf](https://github.com/mnahkies/openapi-code-generator/commit/4340caf009684a9034d1b90e4dc4753ab174e131)), closes [#280](https://github.com/mnahkies/openapi-code-generator/issues/280)

### BREAKING CHANGES

- `peerDependency` changed to `joi` for users of
  `--schema-builder joi`
- unused symbols `Res` and `StatusCode` dropped from `typescript-axios-runtime`
- `TypedFetchResponse` is removed, use `Res` directly if
  needed

# [0.17.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.16.0...v0.17.0) (2024-12-11)

### Bug Fixes

- support exactOptionalPropertyTypes on client SDKs ([#278](https://github.com/mnahkies/openapi-code-generator/issues/278)) ([5483b12](https://github.com/mnahkies/openapi-code-generator/commit/5483b12b65e977be13b5ce8728c94865c2d9e35d)), closes [#131](https://github.com/mnahkies/openapi-code-generator/issues/131)

- fix!: angular modules have unique export names (#270) ([2d4d43b](https://github.com/mnahkies/openapi-code-generator/commit/2d4d43b1c0a1a75946e5fbb3a3495d20d0386c16)), closes [#270](https://github.com/mnahkies/openapi-code-generator/issues/270)

### Features

- defaultHeaders is optional ([#274](https://github.com/mnahkies/openapi-code-generator/issues/274)) ([fc7cc62](https://github.com/mnahkies/openapi-code-generator/commit/fc7cc62cf26d84543606fb52b0a8edaa61655046))
- support http verb 'head' ([#271](https://github.com/mnahkies/openapi-code-generator/issues/271)) ([4841fed](https://github.com/mnahkies/openapi-code-generator/commit/4841fed79128da41c415da0496646d27abebbcee))
- support servers at path / operation level + variables ([#272](https://github.com/mnahkies/openapi-code-generator/issues/272)) ([969ca68](https://github.com/mnahkies/openapi-code-generator/commit/969ca68e9e069a80b42d6a050cfd7a8cdbbfeb91))

### BREAKING CHANGES

- angular service exports suffixed with `Service`

# [0.16.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.15.0...v0.16.0) (2024-11-02)

### Bug Fixes

- format/emit in parallel ([#265](https://github.com/mnahkies/openapi-code-generator/issues/265)) ([8f9c009](https://github.com/mnahkies/openapi-code-generator/commit/8f9c009daf0d861b3d42f1035ec7cc37053769d0))

- feat!: dynamic filename conventions / no spaces in filenames (#259) ([c6a72b5](https://github.com/mnahkies/openapi-code-generator/commit/c6a72b5ebc02ad2524fa14be49a6295b965a272b)), closes [#259](https://github.com/mnahkies/openapi-code-generator/issues/259)

### Features

- safer identifier transformation ([#260](https://github.com/mnahkies/openapi-code-generator/issues/260)) ([2bad95c](https://github.com/mnahkies/openapi-code-generator/commit/2bad95c63f57319a187996e88ba8be81e343e5a3))
- unique client export names ([#263](https://github.com/mnahkies/openapi-code-generator/issues/263)) ([205ee94](https://github.com/mnahkies/openapi-code-generator/commit/205ee94dc26fb8310ebfe91bb3c0eaa932ca0640)), closes [#259](https://github.com/mnahkies/openapi-code-generator/issues/259)

### BREAKING CHANGES

- emitted filenames may change if not already in
  `kebab-case` format. Use `--filename-convention` if an alternative
  convention such as `camel-case` is preferred.

# [0.15.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.14.0...v0.15.0) (2024-10-27)

### Bug Fixes

- **docs:** improve meta tags ([#255](https://github.com/mnahkies/openapi-code-generator/issues/255)) ([345b0d8](https://github.com/mnahkies/openapi-code-generator/commit/345b0d80954d85bc3b1e033dc6ee58cdb93e9ba4))
- validator uses new yaml sources ([a41dbd4](https://github.com/mnahkies/openapi-code-generator/commit/a41dbd493668c3455052ff86489fc9138da09ced))

### Features

- emit unique symbol names for Implementation / createRouter functions ([#258](https://github.com/mnahkies/openapi-code-generator/issues/258)) ([390bf7d](https://github.com/mnahkies/openapi-code-generator/commit/390bf7ddb7139f217590e6da4ee836cebca330bd)), closes [#111](https://github.com/mnahkies/openapi-code-generator/issues/111)
- support emitting abstract classes for implementation types ([#256](https://github.com/mnahkies/openapi-code-generator/issues/256)) ([d2b8276](https://github.com/mnahkies/openapi-code-generator/commit/d2b8276b57252fc6a1f5803f20773af696247b2d))

# [0.14.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.13.0...v0.14.0) (2024-10-12)

### Bug Fixes

- allow $ref to be used as a schema property ([#250](https://github.com/mnahkies/openapi-code-generator/issues/250)) ([9c09191](https://github.com/mnahkies/openapi-code-generator/commit/9c091911ec7128fbefef242c0e843788fab5b60f))
- **docs:** use absolute url for og:image ([#253](https://github.com/mnahkies/openapi-code-generator/issues/253)) ([d704219](https://github.com/mnahkies/openapi-code-generator/commit/d70421959b255a49fba840d98007c5a56ae7df5d))
- handle `type: "null"` in `anyOf` / `oneOf` / `allOf` ([#252](https://github.com/mnahkies/openapi-code-generator/issues/252)) ([9713c96](https://github.com/mnahkies/openapi-code-generator/commit/9713c96e5f31c5d23f5f77d3adf0ecd3c8f40a34))

### Features

- support loading relative remote uris ([#254](https://github.com/mnahkies/openapi-code-generator/issues/254)) ([4dc855c](https://github.com/mnahkies/openapi-code-generator/commit/4dc855cd222556272488ef543f195e06f8ba2957)), closes [#43](https://github.com/mnahkies/openapi-code-generator/issues/43)

# [0.13.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.12.1...v0.13.0) (2024-09-20)

- feat!: parse/validate request headers (#247) ([682d0c9](https://github.com/mnahkies/openapi-code-generator/commit/682d0c9f081400a0465ff8aa391c85a85e3e8462)), closes [#247](https://github.com/mnahkies/openapi-code-generator/issues/247)

### Features

- include urls from servers array in basePath type ([#246](https://github.com/mnahkies/openapi-code-generator/issues/246)) ([212c434](https://github.com/mnahkies/openapi-code-generator/commit/212c434da73f95645499889cafa11e7bc19675ac))
- suppport default values ([#241](https://github.com/mnahkies/openapi-code-generator/issues/241)) ([6127cc8](https://github.com/mnahkies/openapi-code-generator/commit/6127cc8a06c818454e8aaca4f3a3fac03c5518a2))

### BREAKING CHANGES

- requests receiving incorrect request header parameters
  will now fail with a validation error

## [0.12.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.12.0...v0.12.1) (2024-08-17)

### Bug Fixes

- allow number array query param ([#236](https://github.com/mnahkies/openapi-code-generator/issues/236)) ([3ace597](https://github.com/mnahkies/openapi-code-generator/commit/3ace597489bde7103bc8b3fbae6f11238c5c3fdf)), closes [#235](https://github.com/mnahkies/openapi-code-generator/issues/235)
- **fetch/axios:** correctly merge headers from opts ([#231](https://github.com/mnahkies/openapi-code-generator/issues/231)) ([5efc36e](https://github.com/mnahkies/openapi-code-generator/commit/5efc36e5c15d3995c46486677ccce680a5c95602))

### Features

- add e2e test suite ([#235](https://github.com/mnahkies/openapi-code-generator/issues/235)) ([9209a3f](https://github.com/mnahkies/openapi-code-generator/commit/9209a3faf57e857b415e68a1ecaa864946fa3e40))

# [0.12.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.11.2...v0.12.0) (2024-08-05)

### Features

- support remote specs with authentication ([#230](https://github.com/mnahkies/openapi-code-generator/issues/230)) ([5beee35](https://github.com/mnahkies/openapi-code-generator/commit/5beee35b44b8351410cd98eff5409d076f87157a)), closes [#229](https://github.com/mnahkies/openapi-code-generator/issues/229)

## [0.11.2](https://github.com/mnahkies/openapi-code-generator/compare/v0.11.1...v0.11.2) (2024-07-29)

### Bug Fixes

- improve seo, use plausible ([#226](https://github.com/mnahkies/openapi-code-generator/issues/226)) ([e32afd5](https://github.com/mnahkies/openapi-code-generator/commit/e32afd5b486b4547029121031782b6585fd93321))
- include schemas from all documents in dependency graph ([#227](https://github.com/mnahkies/openapi-code-generator/issues/227)) ([5fa614d](https://github.com/mnahkies/openapi-code-generator/commit/5fa614dd5365af675dab2856a4d17adcad018253))

## [0.11.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.11.0...v0.11.1) (2024-07-27)

### Bug Fixes

- peer dependency ([#224](https://github.com/mnahkies/openapi-code-generator/issues/224)) ([ea0d044](https://github.com/mnahkies/openapi-code-generator/commit/ea0d0442ce75a4a2ba281dae4731614b258cb7f0)), closes [#223](https://github.com/mnahkies/openapi-code-generator/issues/223)

# [0.11.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.10.0...v0.11.0) (2024-06-08)

### Bug Fixes

- **axios:** always apply default headers ([#218](https://github.com/mnahkies/openapi-code-generator/issues/218)) ([9177ae0](https://github.com/mnahkies/openapi-code-generator/commit/9177ae03e3b9285f6a684f452f4610698a696ad6))
- decouple typespec loader from readline ([#215](https://github.com/mnahkies/openapi-code-generator/issues/215)) ([6678381](https://github.com/mnahkies/openapi-code-generator/commit/66783819e2216ecf814a77807233482bada2cf4a)), closes [#212](https://github.com/mnahkies/openapi-code-generator/issues/212)
- decouple validator from readline ([#212](https://github.com/mnahkies/openapi-code-generator/issues/212)) ([8d37c0b](https://github.com/mnahkies/openapi-code-generator/commit/8d37c0b953305b73057ecc1e937788d0507cb4fe))
- make logger compatible with web ([#211](https://github.com/mnahkies/openapi-code-generator/issues/211)) ([204b6a8](https://github.com/mnahkies/openapi-code-generator/commit/204b6a813fe75272bdae0dfa192132974e596206))
- move tsconfig loading ([#214](https://github.com/mnahkies/openapi-code-generator/issues/214)) ([48526f3](https://github.com/mnahkies/openapi-code-generator/commit/48526f3f306f1552b8ab4268b31aef6fdf48b318))

### Features

- add a prettier based formatter ([#213](https://github.com/mnahkies/openapi-code-generator/issues/213)) ([8b0c015](https://github.com/mnahkies/openapi-code-generator/commit/8b0c015e86ff1eb6310257dd322cfe3944926926))

# [0.10.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.9.0...v0.10.0) (2024-05-25)

### Bug Fixes

- an {} schema should be an unknown/any type ([#204](https://github.com/mnahkies/openapi-code-generator/issues/204)) ([b56ac4f](https://github.com/mnahkies/openapi-code-generator/commit/b56ac4f18ddd1ee95cc8e98065cd6c9b360de18b)), closes [#200](https://github.com/mnahkies/openapi-code-generator/issues/200)
- **deps:** update angular monorepo ([#175](https://github.com/mnahkies/openapi-code-generator/issues/175)) ([245f62a](https://github.com/mnahkies/openapi-code-generator/commit/245f62a9901e86dc1fced053259d171dfa03a0c4))
- **deps:** update dependency @biomejs/biome to v1.7.2 ([#176](https://github.com/mnahkies/openapi-code-generator/issues/176)) ([f754a4a](https://github.com/mnahkies/openapi-code-generator/commit/f754a4afd7f4b5a12e1f1f6d03d38098ceda796e))
- **deps:** update dependency ajv to v8.13.0 ([#183](https://github.com/mnahkies/openapi-code-generator/issues/183)) ([a215cd1](https://github.com/mnahkies/openapi-code-generator/commit/a215cd1821ae9193284ead114d566e01e2b1587d))
- **docs:** correct header level ([#209](https://github.com/mnahkies/openapi-code-generator/issues/209)) ([e22bc24](https://github.com/mnahkies/openapi-code-generator/commit/e22bc24293842df429ff18e4b77e7504e1c27ec8))
- improve handling of cli boolean params ([#205](https://github.com/mnahkies/openapi-code-generator/issues/205)) ([24cd899](https://github.com/mnahkies/openapi-code-generator/commit/24cd899cf3d523d2e4b1daf59311cb8c2bfb3e45))
- joi supports email / date-time string formats ([#206](https://github.com/mnahkies/openapi-code-generator/issues/206)) ([1981108](https://github.com/mnahkies/openapi-code-generator/commit/1981108114e7956ce0c3e5b5d67cb0b412a61fc4))
- make renovate less noisy ([#197](https://github.com/mnahkies/openapi-code-generator/issues/197)) ([88d0a57](https://github.com/mnahkies/openapi-code-generator/commit/88d0a572649466296498764f079b44e9ed32ffc8))
- move script to \_app ([#167](https://github.com/mnahkies/openapi-code-generator/issues/167)) ([04bf9bb](https://github.com/mnahkies/openapi-code-generator/commit/04bf9bb66cfd62178e90c27674a588325b12c662))
- only allow publish of releases from latest main ([#161](https://github.com/mnahkies/openapi-code-generator/issues/161)) ([8f2d698](https://github.com/mnahkies/openapi-code-generator/commit/8f2d69825d43eba9653c7c0acb2ea1b864b610df))
- provide a user ([#164](https://github.com/mnahkies/openapi-code-generator/issues/164)) ([a935611](https://github.com/mnahkies/openapi-code-generator/commit/a93561138ef7dc37ec0ce9d626b5894fc341016f))
- replace default nextra meta descriptions ([#168](https://github.com/mnahkies/openapi-code-generator/issues/168)) ([4c8bf6c](https://github.com/mnahkies/openapi-code-generator/commit/4c8bf6c60f66f86101d81ea7c67d5caa6b40e017))
- set url ([#166](https://github.com/mnahkies/openapi-code-generator/issues/166)) ([6c62f65](https://github.com/mnahkies/openapi-code-generator/commit/6c62f652fdb51b53914e129e60b37cdefe548adf)), closes [/github.com/tschaub/gh-pages/issues/384#issuecomment-1236047843](https://github.com//github.com/tschaub/gh-pages/issues/384/issues/issuecomment-1236047843)
- try git config ([#165](https://github.com/mnahkies/openapi-code-generator/issues/165)) ([b6a6715](https://github.com/mnahkies/openapi-code-generator/commit/b6a67158029d4b1cd3388ae0564fb88695781f11))

### Features

- new documentation website ([#162](https://github.com/mnahkies/openapi-code-generator/issues/162)) ([ba002cf](https://github.com/mnahkies/openapi-code-generator/commit/ba002cf208f2bb6b51299c6655f0b1bec22e2d93))
- publish docs from ci, add ga to docs ([#163](https://github.com/mnahkies/openapi-code-generator/issues/163)) ([f935bb5](https://github.com/mnahkies/openapi-code-generator/commit/f935bb5a1e07c52dc1fee81ca5f53cace9f94362))

# [0.9.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.8.0...v0.9.0) (2024-04-27)

### Bug Fixes

- allow options ([#151](https://github.com/mnahkies/openapi-code-generator/issues/151)) ([5d45385](https://github.com/mnahkies/openapi-code-generator/commit/5d45385642bfbc6da6902af9c05435596441e368))

### Features

- support loading input from uri ([#150](https://github.com/mnahkies/openapi-code-generator/issues/150)) ([cce87ba](https://github.com/mnahkies/openapi-code-generator/commit/cce87ba7137c3e0c833014ffa5c4f5d2a32f317d)), closes [#43](https://github.com/mnahkies/openapi-code-generator/issues/43)
- support typespec as an input format ([#158](https://github.com/mnahkies/openapi-code-generator/issues/158)) ([b1cdbf4](https://github.com/mnahkies/openapi-code-generator/commit/b1cdbf4d2675312a19478a1770fcd528a5eb2f18)), closes [#148](https://github.com/mnahkies/openapi-code-generator/issues/148)

# [0.8.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.7.0...v0.8.0) (2024-04-07)

### Features

- joi number min/max validation ([#143](https://github.com/mnahkies/openapi-code-generator/issues/143)) ([179ea58](https://github.com/mnahkies/openapi-code-generator/commit/179ea5853d170b717c09d75ffdc3bbb0e738e577)), closes [#140](https://github.com/mnahkies/openapi-code-generator/issues/140)
- support basic array validation ([#147](https://github.com/mnahkies/openapi-code-generator/issues/147)) ([1dcb0a8](https://github.com/mnahkies/openapi-code-generator/commit/1dcb0a815b02e89a024aae44f299fa96e65036e8)), closes [/datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00#section-6](https://github.com//datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00/issues/section-6)
- support exclusive min/max and multipleOf ([#144](https://github.com/mnahkies/openapi-code-generator/issues/144)) ([0f473bd](https://github.com/mnahkies/openapi-code-generator/commit/0f473bd4dd68653184601be6b00a2d22324bc466)), closes [#140](https://github.com/mnahkies/openapi-code-generator/issues/140) [#143](https://github.com/mnahkies/openapi-code-generator/issues/143) [#51](https://github.com/mnahkies/openapi-code-generator/issues/51) [/datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00#section-6](https://github.com//datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00/issues/section-6)
- support minimum / maximum for numbers ([#140](https://github.com/mnahkies/openapi-code-generator/issues/140)) ([21f2a76](https://github.com/mnahkies/openapi-code-generator/commit/21f2a7619d53d100cb7d95004bc0306329e689f2)), closes [#51](https://github.com/mnahkies/openapi-code-generator/issues/51)
- support string validation ([#145](https://github.com/mnahkies/openapi-code-generator/issues/145)) ([1602764](https://github.com/mnahkies/openapi-code-generator/commit/1602764e4b1e8cdb385ab284534ff6ba330189a9)), closes [/datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00#section-6](https://github.com//datatracker.ietf.org/doc/html/draft-bhutton-json-schema-validation-00/issues/section-6) [/github.com/nodejs/node/issues/2503#issuecomment-133842814](https://github.com//github.com/nodejs/node/issues/2503/issues/issuecomment-133842814)
- use pre-compiled ajv validators at runtime ([#141](https://github.com/mnahkies/openapi-code-generator/issues/141)) ([5439e9d](https://github.com/mnahkies/openapi-code-generator/commit/5439e9d1856955d8e42e11e3335ce55eb45ba500))

# [0.7.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.6.0...v0.7.0) (2024-03-03)

### Features

- adopt biome for code formatting ([#129](https://github.com/mnahkies/openapi-code-generator/issues/129)) ([b75bc65](https://github.com/mnahkies/openapi-code-generator/commit/b75bc650287bfa8801d634dece70c4eed3fb91d5))
- eliminate unused imports ([#132](https://github.com/mnahkies/openapi-code-generator/issues/132)) ([c3d87ce](https://github.com/mnahkies/openapi-code-generator/commit/c3d87ce2b533a327a6eb68834b3906c72968aee6))
- experimental support for splitting code by tags / route segments ([#134](https://github.com/mnahkies/openapi-code-generator/issues/134)) ([9a23e4f](https://github.com/mnahkies/openapi-code-generator/commit/9a23e4f2ff9e9d7ed0971c7c487a9923ab062abe))
- use strict typescript settings ([#131](https://github.com/mnahkies/openapi-code-generator/issues/131)) ([39758e2](https://github.com/mnahkies/openapi-code-generator/commit/39758e2f23d24adde3218e6ce32863e0fd587f7d)), closes [#129](https://github.com/mnahkies/openapi-code-generator/issues/129)

# [0.6.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.5.0...v0.6.0) (2024-02-19)

### Features

- improve additional properties support ([#126](https://github.com/mnahkies/openapi-code-generator/issues/126)) ([7a8c289](https://github.com/mnahkies/openapi-code-generator/commit/7a8c289e7aa242ee700553f23244be3676579ebc)), closes [#125](https://github.com/mnahkies/openapi-code-generator/issues/125) [#44](https://github.com/mnahkies/openapi-code-generator/issues/44)
- support response validation for joi ([#127](https://github.com/mnahkies/openapi-code-generator/issues/127)) ([30f22a8](https://github.com/mnahkies/openapi-code-generator/commit/30f22a87b6465d251e1154216f708ea4fb9d5dc3)), closes [#112](https://github.com/mnahkies/openapi-code-generator/issues/112)

# [0.5.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.4.0...v0.5.0) (2024-02-10)

### Bug Fixes

- use RouterContext rather than plain Context ([a13c1b7](https://github.com/mnahkies/openapi-code-generator/commit/a13c1b76522c5bdf172229e88b02be1390286fd0))

### Features

- client generators support experimental runtime response validation ([#112](https://github.com/mnahkies/openapi-code-generator/issues/112)) ([f3c3610](https://github.com/mnahkies/openapi-code-generator/commit/f3c361074db22d3de0db044d34cffd2e36772429)), closes [#82](https://github.com/mnahkies/openapi-code-generator/issues/82)
- experimental support for extracting inline schemas ([#123](https://github.com/mnahkies/openapi-code-generator/issues/123)) ([1c11d77](https://github.com/mnahkies/openapi-code-generator/commit/1c11d778f4aa19451e5d8c3271d45a8dc9d12070))

# [0.4.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.3.0...v0.4.0) (2024-01-05)

### Bug Fixes

- incorrect .d.ts path for zod ([#119](https://github.com/mnahkies/openapi-code-generator/issues/119)) ([f0d737d](https://github.com/mnahkies/openapi-code-generator/commit/f0d737dbafff29f5e5ab573bb68ed7ac03eef5ef)), closes [#117](https://github.com/mnahkies/openapi-code-generator/issues/117)
- **koa:** don't camel-case route placeholders ([#120](https://github.com/mnahkies/openapi-code-generator/issues/120)) ([59e1438](https://github.com/mnahkies/openapi-code-generator/commit/59e1438d1f01cd505cb5f93de6cb4937a5133e20)), closes [#118](https://github.com/mnahkies/openapi-code-generator/issues/118) [#118](https://github.com/mnahkies/openapi-code-generator/issues/118)

### Features

- **typescript-koa:** introduce optional "respond" pattern ([c6595a1](https://github.com/mnahkies/openapi-code-generator/commit/c6595a118dcd37bf81b3c22a7f3ddc760a5cf113))

# [0.3.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.2.0...v0.3.0) (2023-12-02)

### Bug Fixes

- decouple schema builders from typescript-koa ([#113](https://github.com/mnahkies/openapi-code-generator/issues/113)) ([f75a80c](https://github.com/mnahkies/openapi-code-generator/commit/f75a80c9cad7cd1b11a282f542fd05b0fb2d2c86)), closes [#112](https://github.com/mnahkies/openapi-code-generator/issues/112)

- feat!: throw discriminable errors indicating point of failure (#95) ([4badd41](https://github.com/mnahkies/openapi-code-generator/commit/4badd4114b1c19e73631b48610751f9229f436c8)), closes [#95](https://github.com/mnahkies/openapi-code-generator/issues/95) [/github.com/mnahkies/openapi-code-generator/pull/95/files#diff-b82e27c39ae18163c6d5547d0bf1c5dd9a92302ae047f160a76ea0c7af5ad7b0](https://github.com//github.com/mnahkies/openapi-code-generator/pull/95/files/issues/diff-b82e27c39ae18163c6d5547d0bf1c5dd9a92302ae047f160a76ea0c7af5ad7b0)

### Features

- add typescript-axios template ([#83](https://github.com/mnahkies/openapi-code-generator/issues/83)) ([c3e045d](https://github.com/mnahkies/openapi-code-generator/commit/c3e045d446e2af9f75f5724a19b58c212376751f))
- include schema builder in client generators ([#114](https://github.com/mnahkies/openapi-code-generator/issues/114)) ([9beb268](https://github.com/mnahkies/openapi-code-generator/commit/9beb2682fdc724871206d18a2c678e56d7c6238b)), closes [#112](https://github.com/mnahkies/openapi-code-generator/issues/112)

### BREAKING CHANGES

- \*\* errors thrown are now wrapped in `KoaRuntimeError`
  objects.

# [0.2.0](https://github.com/mnahkies/openapi-code-generator/compare/v0.1.1...v0.2.0) (2023-11-12)

### Bug Fixes

- allow numeric header values ([#105](https://github.com/mnahkies/openapi-code-generator/issues/105)) ([7feab98](https://github.com/mnahkies/openapi-code-generator/commit/7feab98733584221c28dd1f9b8e1f3097d58e28f))
- handle `"` in string enum values ([#107](https://github.com/mnahkies/openapi-code-generator/issues/107)) ([5b2c341](https://github.com/mnahkies/openapi-code-generator/commit/5b2c341a9a240a62e66c3eda49e80fd36b7c50a1)), closes [/github.com/APIs-guru/openapi-directory/blob/dec74da7a6785d5d5b83bc6a4cebc07336d67ec9/APIs/vercel.com/0.0.1/openapi.yaml#L4810](https://github.com//github.com/APIs-guru/openapi-directory/blob/dec74da7a6785d5d5b83bc6a4cebc07336d67ec9/APIs/vercel.com/0.0.1/openapi.yaml/issues/L4810)
- handle null in enums ([#106](https://github.com/mnahkies/openapi-code-generator/issues/106)) ([b235a7e](https://github.com/mnahkies/openapi-code-generator/commit/b235a7ead75a7655073e67b30a94c980eb9c81ef)), closes [/github.com/APIs-guru/openapi-directory/blob/dec74da7a6785d5d5b83bc6a4cebc07336d67ec9/APIs/vercel.com/0.0.1/openapi.yaml#L4648-L4655](https://github.com//github.com/APIs-guru/openapi-directory/blob/dec74da7a6785d5d5b83bc6a4cebc07336d67ec9/APIs/vercel.com/0.0.1/openapi.yaml/issues/L4648-L4655)
- optional oneOf / allOf / anyOf / $ref's ([#110](https://github.com/mnahkies/openapi-code-generator/issues/110)) ([2ff114a](https://github.com/mnahkies/openapi-code-generator/commit/2ff114ad60df1ab24085d4d6f9ab23e11c2fdd0c))
- skip broken openapi 3.1 validation for now ([#104](https://github.com/mnahkies/openapi-code-generator/issues/104)) ([f6e7956](https://github.com/mnahkies/openapi-code-generator/commit/f6e795629caa2adf9b00d53b2a771134135afdc8)), closes [#103](https://github.com/mnahkies/openapi-code-generator/issues/103)
- use numerical enums when creating zod schema ([#108](https://github.com/mnahkies/openapi-code-generator/issues/108)) ([7564c10](https://github.com/mnahkies/openapi-code-generator/commit/7564c10c730d008629a45f46d1cc074ba225e429)), closes [/github.com/colinhacks/zod/issues/2686#issuecomment-1807096385](https://github.com//github.com/colinhacks/zod/issues/2686/issues/issuecomment-1807096385)

### Features

- basic support for openapi 3.1 ([#109](https://github.com/mnahkies/openapi-code-generator/issues/109)) ([60838d9](https://github.com/mnahkies/openapi-code-generator/commit/60838d93ac8e672f2227d399b3926da17073385e))

## [0.1.1](https://github.com/mnahkies/openapi-code-generator/compare/v0.1.0...v0.1.1) (2023-11-11)

### Bug Fixes

- avoid warning for non-nullable paths ([#90](https://github.com/mnahkies/openapi-code-generator/issues/90)) ([b857182](https://github.com/mnahkies/openapi-code-generator/commit/b8571820109ca31e836b7141f5aac5a88919096b))
- delete files missed in [#92](https://github.com/mnahkies/openapi-code-generator/issues/92) ([#93](https://github.com/mnahkies/openapi-code-generator/issues/93)) ([9ccdd50](https://github.com/mnahkies/openapi-code-generator/commit/9ccdd50a30e6b726ea59c46396929fd0220a3aa6))
- don't coerce strings ([e579295](https://github.com/mnahkies/openapi-code-generator/commit/e57929559a351f3c48590e19c4be8b115ba6de8d))
- unused imports ([#97](https://github.com/mnahkies/openapi-code-generator/issues/97)) ([c2a0ae5](https://github.com/mnahkies/openapi-code-generator/commit/c2a0ae50e2ff9e81181f032ca514a1e974f08321))

# 0.1.0 (2023-10-01)

### Bug Fixes

- avoid type conflict between jasmine and mocha ([bc471ca](https://github.com/mnahkies/openapi-code-generator/commit/bc471caed434717adb53c13379f6e3f9891e1d29))
- dependency graph handles oneOf allOf nesting ([#73](https://github.com/mnahkies/openapi-code-generator/issues/73)) ([52ca608](https://github.com/mnahkies/openapi-code-generator/commit/52ca608368c0af31573b707a2621647859823d7e))
- eslint disable in generated files ([#30](https://github.com/mnahkies/openapi-code-generator/issues/30)) ([1ee33c4](https://github.com/mnahkies/openapi-code-generator/commit/1ee33c4d181a16d43e3a7d81f75db2ea6662e963)), closes [/eslint.org/docs/latest/use/configure/rules#using-configuration-comments-1](https://github.com//eslint.org/docs/latest/use/configure/rules/issues/using-configuration-comments-1)
- implicit any ([74952a7](https://github.com/mnahkies/openapi-code-generator/commit/74952a744b5ed9eba05ffd9a46bdc7ea75cd7683))
- improve null support ([#40](https://github.com/mnahkies/openapi-code-generator/issues/40)) ([c2c3c1f](https://github.com/mnahkies/openapi-code-generator/commit/c2c3c1f4c23e65e71d624e59186a4fb07072f315))
- improve support for nullable types ([#33](https://github.com/mnahkies/openapi-code-generator/issues/33)) ([bedfee0](https://github.com/mnahkies/openapi-code-generator/commit/bedfee015f2af2a638c0afe2fcca00523f670060))
- improve validation to switch between 3.1.0 / 3.0.0 ([#34](https://github.com/mnahkies/openapi-code-generator/issues/34)) ([915456f](https://github.com/mnahkies/openapi-code-generator/commit/915456fa281181652b831d036c65a0387c6cf58b))
- lint ([fe704fa](https://github.com/mnahkies/openapi-code-generator/commit/fe704fa3bd5ef093f244b2d8de05e20e92749c43))
- lint errors ([92a69a8](https://github.com/mnahkies/openapi-code-generator/commit/92a69a88e35f7a79804a9444cfc1e195b08e4c0c))
- logger goes straight to stdout/stderr ([0c39a04](https://github.com/mnahkies/openapi-code-generator/commit/0c39a04ad26fe5b7a62f8b8e8188d4a6ad233cf3))
- master -> main ([#77](https://github.com/mnahkies/openapi-code-generator/issues/77)) ([dade840](https://github.com/mnahkies/openapi-code-generator/commit/dade840c94c0e5e1f47c02440f6e9fb776cceea7))
- plumb through middleware ([#80](https://github.com/mnahkies/openapi-code-generator/issues/80)) ([d02813e](https://github.com/mnahkies/openapi-code-generator/commit/d02813efa3480a0cd827bfd1a7fa191450307374))
- remove broken functionality ([#78](https://github.com/mnahkies/openapi-code-generator/issues/78)) ([3e5dad1](https://github.com/mnahkies/openapi-code-generator/commit/3e5dad197d893eef847686d6ccfa19f046d7308e))
- remove unused, tidy ups ([0be1033](https://github.com/mnahkies/openapi-code-generator/commit/0be1033c48302f5c0d3ae7cdfe9447e635f11cd6))
- replace . in identifiers ([#50](https://github.com/mnahkies/openapi-code-generator/issues/50)) ([ac4ce9b](https://github.com/mnahkies/openapi-code-generator/commit/ac4ce9b5a0ca9d0873f3c02aecaa96c4edbeed81))
- request bodies can be optional ([#24](https://github.com/mnahkies/openapi-code-generator/issues/24)) ([810619c](https://github.com/mnahkies/openapi-code-generator/commit/810619c0063606ddfc295ba2e9d2bf0a80938bb7))
- respect optional $ref properties ([#22](https://github.com/mnahkies/openapi-code-generator/issues/22)) ([32e80d8](https://github.com/mnahkies/openapi-code-generator/commit/32e80d8f11e1d60cd3dddbfd9805209c6acf654e))
- share requestBodyAsParameter implementation ([2f7477b](https://github.com/mnahkies/openapi-code-generator/commit/2f7477b0595d8ab3389a5910cd639b1cc4feefa6))
- stop angular integration tests building with packages ([feb776d](https://github.com/mnahkies/openapi-code-generator/commit/feb776db56e4900514cf8ccee33aa47176bef093))
- surface status code -> body relationship in angular template ([#63](https://github.com/mnahkies/openapi-code-generator/issues/63)) ([7b1ffe9](https://github.com/mnahkies/openapi-code-generator/commit/7b1ffe916742ac2a8ebf90c769df20b24f4f3769))
- switch to qs and add tests for query string ([#56](https://github.com/mnahkies/openapi-code-generator/issues/56)) ([dbcec86](https://github.com/mnahkies/openapi-code-generator/commit/dbcec86d19932a1ed3180934bebea811c240aff7))
- try using wildcard version to work around lerna publish bug ([#84](https://github.com/mnahkies/openapi-code-generator/issues/84)) ([e35abac](https://github.com/mnahkies/openapi-code-generator/commit/e35abaca1e6ebaf1081a66cee8cc187ac73357e0))
- typescript-fetch mostly generating ([e798731](https://github.com/mnahkies/openapi-code-generator/commit/e7987318c59a4c136cad4833097b7912e993ccdf))
- **typescript-fetch:** omit optional query params ([#2](https://github.com/mnahkies/openapi-code-generator/issues/2)) ([fd10e9b](https://github.com/mnahkies/openapi-code-generator/commit/fd10e9b72a93e1e7e472de96f1cc9d340db63af4))
- use built-in / global fetch ([44eb83e](https://github.com/mnahkies/openapi-code-generator/commit/44eb83e6007ec379860048f7b45bb3d278fa8d69))
- use long form if ([f9b5af4](https://github.com/mnahkies/openapi-code-generator/commit/f9b5af4369867e70a00842b97c700c96333a4a34))
- use merge instead of intersection ([#28](https://github.com/mnahkies/openapi-code-generator/issues/28)) ([062455a](https://github.com/mnahkies/openapi-code-generator/commit/062455a50bbd6eb2b8cd1b902ec2c3565b7b0cba))
- use request body ([#32](https://github.com/mnahkies/openapi-code-generator/issues/32)) ([c0eba77](https://github.com/mnahkies/openapi-code-generator/commit/c0eba77fb9b30a7c32a6a1bfec9ed93a5ce7d739))

### Features

- add script consuming github fetch client ([#4](https://github.com/mnahkies/openapi-code-generator/issues/4)) ([a22d835](https://github.com/mnahkies/openapi-code-generator/commit/a22d8355152046e2a5a7ebda2f8c8460ee2f5612))
- better support for additional properties ([#57](https://github.com/mnahkies/openapi-code-generator/issues/57)) ([e69881b](https://github.com/mnahkies/openapi-code-generator/commit/e69881b5e682d6799528a0b0b49dbb3b669dc7d1))
- clients default params to {} when none are required ([#36](https://github.com/mnahkies/openapi-code-generator/issues/36)) ([1ffdc52](https://github.com/mnahkies/openapi-code-generator/commit/1ffdc52f8c2b5358d59346c0eb54032a0708b4b5))
- config flag to switch schema parser ([#39](https://github.com/mnahkies/openapi-code-generator/issues/39)) ([336e923](https://github.com/mnahkies/openapi-code-generator/commit/336e923b3e25aeb63307c70d430e0fd68f553e67)), closes [#13](https://github.com/mnahkies/openapi-code-generator/issues/13)
- fetch client supports abort signals ([#65](https://github.com/mnahkies/openapi-code-generator/issues/65)) ([e646771](https://github.com/mnahkies/openapi-code-generator/commit/e646771a75643e8b53525ef9693c082ab372c22d))
- improve client generation ([#35](https://github.com/mnahkies/openapi-code-generator/issues/35)) ([48a806a](https://github.com/mnahkies/openapi-code-generator/commit/48a806a18480565e4299f2b37555bf630f864258))
- initial support for anyOf ([#55](https://github.com/mnahkies/openapi-code-generator/issues/55)) ([a61cbb9](https://github.com/mnahkies/openapi-code-generator/commit/a61cbb92a6a656a81b6c52b65ebd51c473f2c48a)), closes [#46](https://github.com/mnahkies/openapi-code-generator/issues/46)
- initial support for oneOf ([#23](https://github.com/mnahkies/openapi-code-generator/issues/23)) ([1619bf7](https://github.com/mnahkies/openapi-code-generator/commit/1619bf781b6b1f623a37ec2a7cde2ed2990bec06))
- move more static code into koa runtime ([#21](https://github.com/mnahkies/openapi-code-generator/issues/21)) ([0b175af](https://github.com/mnahkies/openapi-code-generator/commit/0b175afebcb394a381326b38827308578e4f907c))
- move static code to normal files ([#20](https://github.com/mnahkies/openapi-code-generator/issues/20)) ([2897680](https://github.com/mnahkies/openapi-code-generator/commit/2897680d8429466984724a2980f1b250fde851e7))
- new approach to server stubs ([#9](https://github.com/mnahkies/openapi-code-generator/issues/9)) ([aff4835](https://github.com/mnahkies/openapi-code-generator/commit/aff48352dc7244175bc9abaacc6412f3c288e895))
- order schemas correctly ([#37](https://github.com/mnahkies/openapi-code-generator/issues/37)) ([9f899dd](https://github.com/mnahkies/openapi-code-generator/commit/9f899dd641f7ff20a21556a1851802129866b412))
- overhaul docs / publish to npm ([#75](https://github.com/mnahkies/openapi-code-generator/issues/75)) ([f9386ab](https://github.com/mnahkies/openapi-code-generator/commit/f9386ab74ef3e7c6eff7040bd86d4efeccdfd868))
- response body validation and types ([#29](https://github.com/mnahkies/openapi-code-generator/issues/29)) ([ffc8f20](https://github.com/mnahkies/openapi-code-generator/commit/ffc8f20487c11f339d08c2493ba68b23fea041f9)), closes [#11](https://github.com/mnahkies/openapi-code-generator/issues/11)
- rework input schema parsing ([#25](https://github.com/mnahkies/openapi-code-generator/issues/25)) ([7bae0ad](https://github.com/mnahkies/openapi-code-generator/commit/7bae0ad0c5c3d49ab172df44f5ae1b4332aaa8be))
- support circular references ([#58](https://github.com/mnahkies/openapi-code-generator/issues/58)) ([48f8d89](https://github.com/mnahkies/openapi-code-generator/commit/48f8d89f668edcd98d37146ac8763fbc71953049)), closes [#49](https://github.com/mnahkies/openapi-code-generator/issues/49)
- support loading from literal ([5e47ed0](https://github.com/mnahkies/openapi-code-generator/commit/5e47ed0b10efc24c267112cafe77a120388d58b4))
- support string enums in zod parsing ([efe2e2e](https://github.com/mnahkies/openapi-code-generator/commit/efe2e2e116dbd87198d647e8dfaddade311320b8))
- support zod for parsing inputs ([e0c1b88](https://github.com/mnahkies/openapi-code-generator/commit/e0c1b88b9dec1946566696ea367933cb48ba9d2b))
- use commander for cli args for better ux ([#76](https://github.com/mnahkies/openapi-code-generator/issues/76)) ([26d7401](https://github.com/mnahkies/openapi-code-generator/commit/26d7401cb635bdf7b3f0b649adc7f792a5710ad6))
- zod schema builder supports allOf ([#27](https://github.com/mnahkies/openapi-code-generator/issues/27)) ([b09fcc9](https://github.com/mnahkies/openapi-code-generator/commit/b09fcc957116555953c96723db3aafdff094b92e))
