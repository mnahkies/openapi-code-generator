I've reviewed [PR #593](https://github.com/mnahkies/openapi-code-generator/pull/593/files), including the diff and your existing runtime implementations.

**I'd be inclined to merge this as initial OpenAPI 3.2 support**, with a couple of additional tests. Both Express and Koa are capable of supporting `QUERY` upstream, so I'd also plan a relatively small follow-up PR for server support.

## 1. HTTP QUERY support upstream

`QUERY` is now officially standardised in [RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html). It's safe and idempotent, like GET, but explicitly supports request bodies. [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc10008.html?utm_source=chatgpt.com)

| Technology         | Support | Notes                                              |
| ------------------ | ------- | -------------------------------------------------- |
| Node.js 20         | ✅      | ≥20.19.3                                           |
| Node.js 22         | ✅      | ≥22.2.0                                            |
| Node.js 24+        | ✅      | Supported                                          |
| Express 5          | ✅      | Native `router.query()`                            |
| `@types/express`   | ⚠️      | Latest upstream declarations make `query` optional |
| Koa                | ✅      | Delegates HTTP handling to Node                    |
| `@koa/router`      | ✅      | Dynamically registers Node's HTTP methods          |
| `koa-body`         | ⚠️      | Requires configuration                             |
| Fetch              | ✅      | Use uppercase `QUERY`                              |
| Axios              | ✅      | Current upstream `Method` type includes `QUERY`    |
| Angular HttpClient | 🟡      | Generic `request()` should work, needs testing     |

### Express

Express now explicitly documents both [app.query()](https://expressjs.com/en/5x/api/application/#app.query) and [router.query()](https://expressjs.com/en/5x/api/router/), including the minimum Node versions. [Express.js 5.x](https://expressjs.com/en/5x/api/application/?utm_source=chatgpt.com)

Your existing generator already emits essentially the right code:

```ts
router.query("/search", async (req, res, next) => {
  // ...
})
```

The complication is that [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped/blob/master/types/express-serve-static-core/index.d.ts) currently declares:

```ts
query?: IRouterMatcher<this, "query">
```

I'd generate a runtime guard for routers that actually use `QUERY`:

```ts
if (!router.query) {
  throw new Error("HTTP QUERY requires Node.js >=20.19.3 <21 or >=22.2.0")
}

router.query("/search", async (req, res, next) => {
  // ...
})
```

That provides TypeScript narrowing and a useful startup failure. You'd also need to check your minimum supported Express typings.

### Koa

This is slightly more interesting.

Looking at the upstream [router implementation](https://github.com/koajs/router/blob/master/src/router.ts) and [HTTP method utilities](https://github.com/koajs/router/blob/master/src/utils/http-methods.ts), it generates method handlers dynamically from:

```ts
http.METHODS.map((method) => method.toLowerCase())
```

So `router.query()` exists at runtime on supported Node versions.

However, there are three things to deal with:

- The default list of implemented methods used by `router.allowedMethods()` excludes `QUERY`.
- TypeScript support for dynamically registered methods depends on the router configuration and version.
- Your [Koa runtime](https://github.com/mnahkies/openapi-code-generator/blob/main/packages/typescript-koa-runtime/src/server.ts) uses `koa-body`, which defaults to parsing only POST, PUT and PATCH. [GitHub](https://github.com/koajs/koa-body?utm_source=chatgpt.com)

You could use the explicitly typed registration API:

```ts
router.register("/search", ["QUERY"], handler, {
  name: "search",
})
```

And configure the body parser:

```ts
koaBody({
  parsedMethods: ["POST", "PUT", "PATCH", "QUERY"],
  ...body,
})
```

I'd also include `QUERY` in the router's configured methods whenever generating a router containing a QUERY operation.

### CORS is another gotcha

Both `cors` and `@koa/cors` exclude `QUERY` from their default allowed methods. [expressjs/cors: Node.js CORS middleware · GitHub](https://github.com/expressjs/cors?utm_source=chatgpt.com)

Given both your runtimes provide a convenient `startServer()` function, I'd update their defaults too. Otherwise your generated Fetch client could work perfectly in Node and fail immediately in a browser against your generated server.

## 2. Other OpenAPI 3.2 features worth supporting

I've gone through the [3.2.1 specification](https://spec.openapis.org/oas/v3.2.1.html) and the [official upgrade guide](https://learn.openapis.org/upgrading/v3.1-to-v3.2.html). [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

Here's how I'd prioritise them specifically for your generator.

| Feature                                       | Priority | Estimated effort |
| --------------------------------------------- | -------- | ---------------- |
| `components.mediaTypes` and media type `$ref` | High     | Small–medium     |
| Optional response descriptions                | High     | Small            |
| `in: querystring`                             | High     | Medium           |
| `discriminator.defaultMapping`                | High     | Medium           |
| `$self` reference resolution                  | High     | Medium           |
| `additionalOperations`                        | Medium   | Medium           |
| `itemSchema` and streaming responses          | Medium   | Large            |
| Cookie serialization style                    | Medium   | Small–medium     |
| Enhanced multipart encoding                   | Medium   | Large            |
| Hierarchical tags                             | Low      | Small            |
| Server names                                  | Low      | Small            |
| Enhanced examples                             | Low      | Small            |
| OAuth enhancements                            | Low      | Small–medium     |
| XML node types                                | Low      | Large            |

### Reusable media types

This is probably the first thing I'd implement.

```yaml
components:
  mediaTypes:
    UserJson:
      schema:
        $ref: "#/components/schemas/User"

paths:
  /user:
    get:
      responses:
        "200":
          content:
            application/json:
              $ref: "#/components/mediaTypes/UserJson"
```

Previously, you could reference schemas, request bodies and responses, but couldn't directly reuse the Media Type Object like this. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

I'd expect this to fit relatively naturally into your existing reference resolution machinery.

The risk with accepting 3.2 documents without supporting this is accidentally generating an untyped response because the generator sees no inline `schema`.

### Response descriptions are now optional

A particularly easy one to miss.

```yaml
responses:
  "204": {}
  "400":
    summary: Invalid request
```

3.2 adds `summary` and removes the requirement for `description`. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

I'd check your internal OpenAPI types and anywhere you're generating JSDoc or passing descriptions into string manipulation functions.

### `in: querystring`

This is distinct from the new HTTP method, and arguably more useful.

```yaml
parameters:
  - name: filters
    in: querystring
    content:
      application/x-www-form-urlencoded:
        schema:
          type: object
          properties:
            search:
              type: string
            limit:
              type: integer
            tags:
              type: array
              items:
                type: string
          additionalProperties: false
```

This describes the entire query string as a single value. It allows you to express constraints across query parameters that were previously difficult or impossible to represent.

For example:

- Mutually exclusive parameters.
- Conditionally required parameters.
- `additionalProperties: false`.
- `oneOf` across parameter combinations.

It must use `content`, can only appear once, and cannot coexist with ordinary `in: query` parameters in the same operation. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

Given your existing runtime validation support, I think this would be a particularly valuable addition.

### Optional discriminators and `defaultMapping`

```yaml
Animal:
  oneOf:
    - $ref: "#/components/schemas/Cat"
    - $ref: "#/components/schemas/Dog"
    - $ref: "#/components/schemas/OtherAnimal"
  discriminator:
    propertyName: type
    mapping:
      cat: "#/components/schemas/Cat"
      dog: "#/components/schemas/Dog"
    defaultMapping: "#/components/schemas/OtherAnimal"
```

The discriminator property can now be optional if a default mapping is provided. The default also handles unmapped values. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

This could have implications for your:

- TypeScript discriminated unions.
- Zod v3 and v4 discriminated unions.
- Joi alternatives.
- Schema transformation and inferred required properties.

I'd be particularly careful here because a discriminator is a schema selection hint and mustn't change the underlying JSON Schema validation result.

### `$self`

```yaml
openapi: 3.2.0
$self: https://example.com/specifications/api.yaml
```

This establishes the document's canonical identity and base URI for resolving relative references. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

If someone downloads that document to disk and runs your generator against it, relative references can resolve differently to what your existing loader expects.

I'd explicitly detect this until supported, especially given your multi-file specification support.

### `additionalOperations`

```yaml
paths:
  /cache:
    additionalOperations:
      PURGE:
        operationId: purgeCache
        responses:
          "204":
            description: Cache cleared
```

This supports arbitrary HTTP methods, including WebDAV and custom methods.

The method names are **case-sensitive** and must be preserved exactly. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

I agree with the contributor's decision to reject these for now.

Longer term, I'd separate the concept of a recognised OpenAPI Path Item field from the HTTP method used by an operation. Otherwise the existing `HttpMethod` union becomes increasingly restrictive.

### Streaming and `itemSchema`

Probably the most interesting larger feature.

```yaml
responses:
  "200":
    description: Stream of events
    content:
      text/event-stream:
        itemSchema:
          type: object
          properties:
            event:
              type: string
            data:
              type: string
```

3.2 explicitly models sequential media types, including:

- Server-sent events.
- NDJSON.
- JSON text sequences.
- Streaming multipart content.

`itemSchema` applies independently to each item, whereas `schema` describes the complete content. [spec.openapis.org](https://spec.openapis.org/oas/v3.2.1.html?utm_source=chatgpt.com)

I'd consider generating something along the lines of:

```ts
AsyncIterable<Event>
```

With incremental runtime validation, cancellation support and backpressure.

I'd definitely make this a separate project given the differences between Fetch, Axios, Angular and server implementations.

### Lower-priority additions

Other features worth tracking include:

- **Tags** — `parent`, `kind`, `summary`, allowing hierarchical grouping.
- **Servers** — `name`, potentially useful for generated server selection APIs.
- **Examples** — `dataValue` and `serializedValue`.
- **Security** — OAuth device authorization flow, authorization server metadata and deprecated security schemes.
- **Multipart** — `prefixEncoding`, `itemEncoding` and nested encoding.
- **Cookies** — dedicated `cookie` serialization style.
- **XML** — `nodeType`, including improved text and CDATA modelling.

## 3. Specific review feedback for #593

There are a few things I'd raise on the PR itself.

### A. The change isn't isolated to Fetch

The PR modifies the shared `HttpMethod` union and `httpMethods` set.

That means all generators consuming `input.allOperations()` potentially receive QUERY operations now.

I'd want explicit coverage for:

| Template             | Expected behaviour                             |
| -------------------- | ---------------------------------------------- |
| `typescript-fetch`   | Generates working client                       |
| `typescript-axios`   | Generates working client                       |
| `typescript-angular` | Generates working client or explicit rejection |
| `typescript-express` | Explicit rejection, as proposed                |
| `typescript-koa`     | Explicit rejection, as proposed                |

In particular, the current upstream [Axios declarations](https://github.com/axios/axios/blob/v1.x/index.d.ts) include `QUERY`, and your Axios runtime uses `axios.request()`, so there's a decent chance this already works.

### B. The Fetch test doesn't actually send a request

The new test is named:

```ts
it("sends the JSON request body with an OpenAPI 3.2 QUERY operation", ...)
```

But it asserts against generated source code:

```ts
expect(client).toMatch(/method:\s*"QUERY",\s*body\b/)
```

That's a useful regression test, but I'd also add an integration test that exercises the generated client against a real HTTP server.

I ran a small loopback test with Node 24.24.0 and native Fetch:

| Method supplied to Fetch | HTTP response                |
| ------------------------ | ---------------------------- |
| `QUERY`                  | 200, body received correctly |
| `query`                  | 400                          |

This is a subtle difference from the more familiar HTTP methods. Preserving uppercase `QUERY` matters.

### C. Accepting 3.2 means accepting more than QUERY

This is my biggest concern with the PR.

Previously, users supplying OpenAPI 3.2 documents would encounter an explicit unsupported-version error during validation. Now documents containing valid 3.2 features can pass validation and enter the generator.

I'd particularly investigate what happens with:

```yaml
in: querystring
```

```yaml
content:
  application/json:
    $ref: "#/components/mediaTypes/Foo"
```

```yaml
content:
  application/x-ndjson:
    itemSchema:
      type: string
```

I'd prefer explicit unsupported-feature errors over silently generating an incorrect client.

I wouldn't require the contributor to implement all these features, though.

### D. Empty `additionalOperations`

The new check is:

```ts
if (paths.additionalOperations) {
  throw new Error("additionalOperations are not supported")
}
```

I'd suggest:

```ts
if (Object.keys(paths.additionalOperations ?? {}).length > 0) {
  throw new Error("additionalOperations are not supported")
}
```

An empty map doesn't actually introduce any unsupported operations.

I'd also include the path and unsupported method names in the error.

### E. `TRACE` is already silently unsupported

I noticed this in the diff context:

```ts
// | "TRACE"
```

`TRACE` has been supported by OpenAPI since 3.0, although Fetch forbids sending it.

Given the rationale for rejecting `additionalOperations` is preventing silent omission of operations, I'd consider applying the same principle to `TRACE`.

That could be a separate issue.

### F. Hyperjump dependency compatibility

The new static import:

```ts
import {validate as validate3_2} from "@hyperjump/json-schema/openapi-3-2"
```

I'd verify that your **minimum declared dependency version** provides this export.

The lockfile resolving to a compatible version doesn't necessarily guarantee this for downstream installations. A missing static import would break generation even for users exclusively using 3.0 or 3.1.

### G. Safe and idempotent semantics

If you ever add retry policies, caching, or TanStack Query generation, remember that `QUERY` is semantically closer to GET than POST.

In particular, an HTTP cache supporting QUERY must incorporate the request body and associated metadata into its cache key. [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc10008.html?utm_source=chatgpt.com)

## My recommendation

I'd keep the community PR reasonably focused.

**Before merging:**

- Verify Axios and Angular behaviour.
- Add regression tests for both server rejection paths.
- Verify the Hyperjump dependency floor.
- Check for silent omissions of `querystring` parameters and referenced media types.
- Document support as partial OpenAPI 3.2 support.

**Follow-up PRs, in order:**

1. Express and Koa QUERY support, including CORS and body parsing.
2. Reusable media types and optional response descriptions.
3. `in: querystring`.
4. `discriminator.defaultMapping` and `$self`.
5. Arbitrary HTTP methods and streaming support.

I wouldn't turn a 137-line community contribution into a requirement to implement the entire 3.2 specification. The contributor has taken a sensible incremental approach, particularly with the explicit unsupported-operation errors.
