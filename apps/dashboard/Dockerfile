# Use a Node.js base image
FROM node:20-alpine

# Use ARG to accept build arguments for runtime and Next.js public env
ARG DATABASE_URL
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG SUPABASE_SERVICE_KEY
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL
ARG NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL
ARG NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL
ARG NEXT_PUBLIC_ASKABLE_BASE_URL

# Set the environment variable for the build stage
ENV DATABASE_URL=${DATABASE_URL:-postgres://postgres.ghhdcwtankrxyyiqvcot:QJDr6b*B8nU!mcJ@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true}
ENV SUPABASE_URL=${SUPABASE_URL}
ENV SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
ENV SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL=${NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL}
ENV NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL=${NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL}
ENV NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL=${NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL:-https://askable.gentic.in}
ENV NEXT_PUBLIC_ASKABLE_BASE_URL=${NEXT_PUBLIC_ASKABLE_BASE_URL:-https://askable.gentic.in}

# Set the working directory in the container
WORKDIR /app

# Copy the entire monorepo to the container
COPY . .

# Install dependencies for the entire monorepo
RUN npm install

# Build the dashboard app (Next.js)
RUN npm run build --workspace=apps/dashboard

# Cloud Run / container networking
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

CMD npm start --workspace=apps/dashboard
