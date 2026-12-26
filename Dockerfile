# Bia (@litline/bia): BFF of the Ory suite, Angular SSR served by Express.
#
# Built from artifacts: the context is this repository and only holds what `Dockerfile.dockerignore` lets in.
#   npm run build && npm run docker:build           builds the application, then the image (and pushes it)
#   PUSH=false npm run docker:build                 same, without pushing (only for this machine)
#
# What it runs comes from `npm run build`: dist/bia (browser + server). The server bundle carries its
# dependencies and has no native modules, so node_modules is not needed and it runs on any arch.
FROM node:24-alpine

ARG VERSION=0.0.0
# Commit it is built from
ARG REVISION=
LABEL org.opencontainers.image.title="bia" \
      org.opencontainers.image.description="Self-service UI and BFF of the Ory suite (@litline/bia)" \
      org.opencontainers.image.source="https://github.com/litline/bia" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

WORKDIR /app

COPY healthcheck.mjs ./healthcheck.mjs
# The ones of the dependencies and the fonts are inside dist/bia
COPY LICENSE ./LICENSE
COPY dist/bia ./dist/bia

# APP_VERSION: shown in the footer of every screen and, with APP_REVISION (the commit), in /health-check
ENV NODE_ENV=production \
    SERVER_PORT=4000 \
    APP_VERSION=${VERSION} \
    APP_REVISION=${REVISION}

USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "healthcheck.mjs"]

CMD ["node", "dist/bia/server/server.mjs"]
