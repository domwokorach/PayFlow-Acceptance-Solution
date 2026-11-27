# Keep the Node major in step with .nvmrc, package.json "engines" and the Jenkins agent image (all Node 24 LTS).
FROM node:24-alpine AS builder
WORKDIR /app
# Reproducible install: exactly what package-lock.json pins.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app ./
EXPOSE 3000
CMD ["npm", "run", "start"]
