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

# Create a startup script that runs migrations and then starts the app
RUN echo '#!/bin/bash\n\
set -e\n\
echo "Running Prisma migrations..."\n\
npx prisma migrate deploy\n\
echo "Generating Prisma client..."\n\
npx prisma generate\n\
echo "Starting application..."\n\
npm run dev' > /app/start.sh && chmod +x /app/start.sh

CMD ["/app/start.sh"]
