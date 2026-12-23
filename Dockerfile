# How Railway builds and runs the panel. Without this file Railway may take the build for a plain
# static site ("Website"): the Caddyfile is then ignored, /api answers index.html and Meta's
# webhook is refused, so nobody can sign in and no WhatsApp message arrives.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/vortomi-frontend/browser /srv
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
