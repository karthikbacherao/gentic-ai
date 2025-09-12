# Use a Node.js base image
FROM node:18-alpine

# Set the working directory in the container
WORKDIR /app

# Copy the entire monorepo to the container
COPY . .

# Install dependencies using the package manager of your choice (e.g., npm, yarn, pnpm)
# This command installs all dependencies for the entire monorepo
RUN npm install

# Build the specific app you want to deploy
# The `turbo run build` command uses Turborepo's caching to only build what's necessary
RUN npx turbo run build --filter=dashboard

# Set the command to run the production server for the specific app
# Cloud Run will use this command as the entrypoint
#CMD npx turbo run start --filter=dashboard
CMD npm start --workspace=apps/dashboard

