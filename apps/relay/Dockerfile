FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/crypto/package.json packages/crypto/package.json
COPY packages/memory/package.json packages/memory/package.json
COPY apps/relay/package.json apps/relay/package.json
COPY apps/pwa/package.json apps/pwa/package.json
RUN npm ci --ignore-scripts
COPY packages/contracts packages/contracts
COPY apps/relay apps/relay
RUN npm run build --workspace @mindedge/contracts && npm run build --workspace @mindedge/relay

FROM node:22-alpine
ENV NODE_ENV=production PORT=8787 HOST=0.0.0.0 MINDEDGE_RELAY_DATA=/data
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/contracts ./packages/contracts
COPY --from=build /app/apps/relay ./apps/relay
RUN mkdir /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -q -O - http://127.0.0.1:8787/health || exit 1
CMD ["node", "apps/relay/dist/run.js"]
