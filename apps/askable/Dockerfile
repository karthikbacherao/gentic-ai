# Use Node.js 18 Alpine image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy the entire monorepo from the parent directory
COPY . .

# Install dependencies
RUN npm install

# Build the askable app
RUN npx turbo run build --filter=askable

# Set working directory to the askable app
WORKDIR /app/apps/askable

# Expose port
EXPOSE 3000

# Start the application
CMD ["npm", "start"]
