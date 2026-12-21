# Keep the Node major in step with .nvmrc, package.json "engines" and the Jenkins agent image (all Node 24 LTS).
FROM node:26-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Reproducible install: exactly what package-lock.json pins.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:26-alpine AS runtime
WORKDIR /app
# Patch the base image's OS packages, and remove the package managers the server never runs (npm, corepack, yarn): they bundle
# their own copies of libraries (for example node-tar) that vulnerability scanners flag, and the runtime only executes server.js.
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-* \
       /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup --system --gid 10001 payflow \
    && adduser --system --uid 10001 --ingroup payflow payflow
COPY --from=builder --chown=10001:10001 /app/public ./public
COPY --from=builder --chown=10001:10001 /app/.next/standalone ./
COPY --from=builder --chown=10001:10001 /app/.next/static ./.next/static
USER 10001:10001
EXPOSE 3000
CMD ["node", "server.js"]
