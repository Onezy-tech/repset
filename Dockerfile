FROM node:20-bullseye

WORKDIR /app

# Copy package files for dependency installation
COPY package.json package-lock.json* ./

# Clean install dependencies and ensure we get the right platform binaries
RUN npm ci --omit=dev && \
    npm ci --include=dev

# Copy the rest of the application
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "dev"]
