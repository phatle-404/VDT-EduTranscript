# Stage 1: Build dependencies & generate Prisma client
FROM node:22-slim AS builder

WORKDIR /usr/src/app

# Install openssl for Prisma
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies (including devDependencies)
RUN npm ci --legacy-peer-deps


# Copy source code
COPY . .

# Generate Prisma Client and build the NestJS project
RUN npx prisma generate
RUN npm run build

# Stage 2: Runtime image
FROM node:22-slim AS runner

WORKDIR /usr/src/app

# Install openssl for Prisma
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/
COPY prisma.config.ts ./


# Install production dependencies only
RUN npm ci --only=production --legacy-peer-deps


# Copy generated Prisma Client from builder stage
COPY --from=builder /usr/src/app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /usr/src/app/node_modules/@prisma/client ./node_modules/@prisma/client

# Copy compile output and scripts
COPY --from=builder /usr/src/app/dist ./dist
COPY docker-entrypoint.sh ./

RUN chmod +x docker-entrypoint.sh

EXPOSE 8080

ENTRYPOINT ["./docker-entrypoint.sh"]
