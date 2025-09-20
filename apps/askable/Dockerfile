# Use Node.js 18 Alpine image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files for dependency installation
COPY package*.json ./
COPY apps/askable/package*.json ./apps/askable/
COPY packages/lib/package*.json ./packages/lib/
COPY packages/ui/package*.json ./packages/ui/
COPY packages/themes/package*.json ./packages/themes/
COPY packages/database/package*.json ./packages/database/

# Install dependencies
RUN npm install

# Copy the entire monorepo
COPY . .

# Build the askable app
RUN npx turbo run build --filter=askable

# Set working directory to the askable app
WORKDIR /app/apps/askable

# Expose port
EXPOSE 3000

# Start the application
CMD ["npm", "start"]
