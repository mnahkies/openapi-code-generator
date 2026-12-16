# @nahkies/openapi-code-generator

[![CI/CD](https://github.com/mnahkies/openapi-code-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/mnahkies/openapi-code-generator/actions?query=branch%3Amain+event%3Apush)
[![npm](https://img.shields.io/npm/v/@nahkies/openapi-code-generator.svg)](https://www.npmjs.com/package/@nahkies/openapi-code-generator)

`@nahkies/openapi-code-generator` is a CLI tool that aims to generate high quality typescript client SDKs,
and API server scaffolding (routing, validation, serialization) from api specifications.

Currently, [OpenAPI 3.0.x](https://spec.openapis.org/oas/v3.0.4.html), [OpenAPI 3.1.x](https://spec.openapis.org/oas/v3.1.1.html),
and [TypeSpec](https://typespec.io/) are supported as input specifications.

With typescript templates for [koa](https://openapi-code-generator.nahkies.co.nz/guides/server-templates/typescript-koa), [express](https://openapi-code-generator.nahkies.co.nz/guides/server-templates/typescript-express), [fetch](https://openapi-code-generator.nahkies.co.nz/guides/client-templates/typescript-fetch), [axios](https://openapi-code-generator.nahkies.co.nz/guides/client-templates/typescript-axios), and [angular](https://openapi-code-generator.nahkies.co.nz/guides/client-templates/typescript-angular) currently available.

The [fetch](https://openapi-code-generator.nahkies.co.nz/guides/client-templates/typescript-fetch) and [axios](https://openapi-code-generator.nahkies.co.nz/guides/client-templates/typescript-axios) templates work great in conjunction with [react-query](https://tanstack.com/query/latest)

> \[!TIP]
> Try out our [interactive playground here](https://openapi-code-generator.nahkies.co.nz/playground)

## Standalone types and validators

Use `typescript-plain` to generate TypeScript types and runtime validators without an HTTP client or server.
For OpenAPI or TypeSpec, the template exports the component schemas in `schemas.ts`, including those unused by operations.

```sh
pnpm exec openapi-code-generator --template typescript-plain --input ./openapi.yaml --output ./models
pnpm exec openapi-code-generator --template typescript-plain --input-type json-schema --input ./schemas --output ./models
```

With `--input-type json-schema`, pass a single file or a directory of JSON and YAML files.
The generator scans subdirectories and follows file references and JSON Pointers such as `#/$defs/Id`.
Each file produces one module in the output directory. For example, `user.json` produces `user.ts` with
`t_user` and `s_user`. Use unique names across files and referenced definitions.

The generator checks object schemas against JSON Schema draft 2020-12 and translates the keywords supported
by its OpenAPI schema builders. It defaults to Zod 4 and closed enums. Use `--schema-builder zod-v3` or
`--schema-builder joi` to change the validator library.

## Contents

- [Documentation](#documentation)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## Documentation

Visit https://openapi-code-generator.nahkies.co.nz/ for detailed documentation including
quick start guides and reference material.

The documentation is built using NextJS / Nextra, and deployed using Github pages.
You can contribute to it in [./packages/documentation](./packages/documentation)

## Project Structure

The repository is structured as a mono repo of several npm packages that work together under [./packages](./packages):

- [openapi-code-generator](./packages/openapi-code-generator)
- [typescript-axios-runtime](./packages/typescript-axios-runtime)
- [typescript-common-runtime](./packages/typescript-common-runtime)
- [typescript-express-runtime](./packages/typescript-express-runtime)
- [typescript-fetch-runtime](./packages/typescript-fetch-runtime)
- [typescript-koa-runtime](./packages/typescript-koa-runtime)

The `openapi-code-generator` package is the main package, whilst the others are supporting packages used at runtime by
the code output by some of the templates.

Integration test definitions live in [./integration-tests-definitions](./integration-tests-definitions) and the generated
code output to [./integration-tests](./integration-tests)

Scripts to refresh the test data live in [./scripts](./scripts)

## Contributing

Contributing guidelines can be found in [./CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT Licensed, see [./LICENSE](./LICENSE)
