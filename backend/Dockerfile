FROM node:24-slim AS core
RUN apt-get update && apt-get install -y --no-install-recommends g++ make && rm -rf /var/lib/apt/lists/*
WORKDIR /core
COPY cpp-core .
RUN make

FROM node:24-slim
ENV NODE_ENV=production CORE_PATH=/usr/local/bin/memlab SAMPLES_PATH=/app/samples
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/database database
COPY backend/src src
COPY tests/samples samples
COPY --from=core /core/build/memlab /usr/local/bin/memlab
USER node
EXPOSE 4000
CMD ["sh", "-c", "node database/migrate.js && node database/seed.js && exec node src/server.js"]
