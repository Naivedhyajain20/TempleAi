FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package-lock.json package.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 SOMPATH_DB=/data/sompath.sqlite
RUN mkdir /data && chown node:node /data
COPY --from=build /app/dist ./dist
COPY server ./server
COPY src/lib/demoPhones.mjs ./src/lib/demoPhones.mjs
USER node
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server/start.mjs"]
