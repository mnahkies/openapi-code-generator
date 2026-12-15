#!/usr/bin/env bash

set -e

pnpm build

docker run -it --rm -p 8080:80 \
  -v $PWD/nginx.default.conf:/etc/nginx/conf.d/default.conf:Z \
  -v $PWD/dist:/usr/share/nginx/html:Z nginx
