#!/usr/bin/env bash

set -e

for version in 3.2.x 3.1.x 3.0.x; do
  OPENAPI_VERSION="$version" pnpm run e2e:generate
  pnpm run e2e:validate
done
