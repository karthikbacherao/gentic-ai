# Use a Node.js base image
FROM node:20-alpine

# Use ARG to accept a build argument for the DB URL
ARG DATABASE_URL
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG SUPABASE_SERVICE_KEY

# Set the environment variable for the build stage
ENV DATABASE_URL=${DATABASE_URL:-postgres://postgres.ghhdcwtankrxyyiqvcot:QJDr6b*B8nU!mcJ@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true}
ENV SUPABASE_URL=${SUPABASE_URL}
ENV SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
ENV SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}

#RUN npx turbo prune --scope=knowledge-source --docker

# The above line provides a default dummy URL if none is passed via --build-arg

# Set the working directory in the container
WORKDIR /app

# Copy the entire monorepo to the container
COPY . .

# Install dependencies using the package manager of your choice (e.g., npm, yarn, pnpm)
# This command installs all dependencies for the entire monorepo
RUN npm install

# Build the specific app you want to deploy
# The `turbo run build` command uses Turborepo's caching to only build what's necessary
RUN npm run build --workspace=apps/knowledge-source

# Set the command to run the production server for the specific app
# Cloud Run will use this command as the entrypoint
#CMD npx turbo run start --filter=dashboard
CMD npm start --workspace=apps/knowledge-source

