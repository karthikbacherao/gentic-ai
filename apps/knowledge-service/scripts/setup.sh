#!/bin/bash

# Knowledge Service Setup Script
# This script helps set up the development environment

set -e

echo "🚀 Setting up Knowledge Service..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    print_status "Checking Node.js installation..."
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_success "Node.js is installed: $NODE_VERSION"
    else
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi
}

# Check if npm is installed
check_npm() {
    print_status "Checking npm installation..."
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_success "npm is installed: $NPM_VERSION"
    else
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    npm install
    print_success "Dependencies installed successfully"
}

# Create environment file
create_env_file() {
    print_status "Creating environment file..."
    
    if [ -f ".env.local" ]; then
        print_warning ".env.local already exists. Skipping creation."
    else
        cat > .env.local << EOF
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/knowledge_service_dev"
DIRECT_URL="postgresql://username:password@localhost:5432/knowledge_service_dev"

# Trigger.dev
TRIGGER_API_KEY="your_trigger_api_key_here"
TRIGGER_SECRET_KEY="your_trigger_secret_key_here"

# Firecrawl
FIRECRAWL_API_KEY="your_firecrawl_api_key_here"

# Supabase
SUPABASE_URL="your_supabase_url_here"
SUPABASE_SERVICE_KEY="your_supabase_service_key_here"

# AI Providers (choose one or both)
# OpenAI (for embeddings)
OPENAI_API_KEY="your_openai_api_key_here"

# Google Generative AI (for embeddings)
GOOGLE_AI_API_KEY="your_google_ai_api_key_here"

# Embedding Provider Selection (optional - auto-detected if not set)
# EMBEDDING_PROVIDER="openai"  # or "google"

# Gentic Scraper API
GENTIC_SCRAPER_URL="https://gentic.in/scrape-page"

# Development
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
EOF
        print_success "Environment file created: .env.local"
        print_warning "Please edit .env.local with your actual API keys and database credentials"
    fi
}

# Check if PostgreSQL is running
check_postgres() {
    print_status "Checking PostgreSQL connection..."
    
    if command -v psql &> /dev/null; then
        if psql -l &> /dev/null; then
            print_success "PostgreSQL is running and accessible"
        else
            print_warning "PostgreSQL is not running or not accessible"
            print_warning "Please start PostgreSQL and ensure it's accessible"
        fi
    else
        print_warning "PostgreSQL client (psql) not found"
        print_warning "Please install PostgreSQL or use a cloud database like Supabase"
    fi
}

# Generate Prisma client
generate_prisma_client() {
    print_status "Generating Prisma client..."
    npx prisma generate
    print_success "Prisma client generated successfully"
}

# Check if database is accessible
check_database() {
    print_status "Checking database connection..."
    
    if [ -f ".env.local" ]; then
        # Source the environment file
        source .env.local
        
        if [ -n "$DATABASE_URL" ] && [ "$DATABASE_URL" != "postgresql://username:password@localhost:5432/knowledge_service_dev" ]; then
            if npx prisma db pull &> /dev/null; then
                print_success "Database connection successful"
            else
                print_warning "Database connection failed. Please check your DATABASE_URL in .env.local"
            fi
        else
            print_warning "Please update DATABASE_URL in .env.local with your actual database connection string"
        fi
    else
        print_warning "Environment file not found. Please run setup first."
    fi
}

# Create database if it doesn't exist
create_database() {
    print_status "Creating database if it doesn't exist..."
    
    if [ -f ".env.local" ]; then
        source .env.local
        
        if [ -n "$DATABASE_URL" ] && [ "$DATABASE_URL" != "postgresql://username:password@localhost:5432/knowledge_service_dev" ]; then
            # Extract database name from URL
            DB_NAME=$(echo $DATABASE_URL | sed 's/.*\///')
            
            # Try to create database
            if createdb $DB_NAME 2>/dev/null; then
                print_success "Database created: $DB_NAME"
            else
                print_warning "Database might already exist or creation failed"
            fi
        else
            print_warning "Please update DATABASE_URL in .env.local first"
        fi
    else
        print_warning "Environment file not found. Please run setup first."
    fi
}

# Push database schema
push_schema() {
    print_status "Pushing database schema..."
    
    if [ -f ".env.local" ]; then
        source .env.local
        
        if [ -n "$DATABASE_URL" ] && [ "$DATABASE_URL" != "postgresql://username:password@localhost:5432/knowledge_service_dev" ]; then
            if npx prisma db push; then
                print_success "Database schema pushed successfully"
            else
                print_error "Failed to push database schema. Please check your database connection."
            fi
        else
            print_warning "Please update DATABASE_URL in .env.local first"
        fi
    else
        print_warning "Environment file not found. Please run setup first."
    fi
}

# Install Trigger.dev CLI
install_trigger_cli() {
    print_status "Installing Trigger.dev CLI..."
    
    if command -v npx &> /dev/null; then
        if npx @trigger.dev/cli --version &> /dev/null; then
            print_success "Trigger.dev CLI is available"
        else
            print_warning "Trigger.dev CLI not found. Please install it manually:"
            print_warning "npm install -g @trigger.dev/cli"
        fi
    else
        print_warning "npx not found. Please install npm first."
    fi
}

# Main setup function
main() {
    echo "=========================================="
    echo "🚀 Knowledge Service Setup"
    echo "=========================================="
    echo
    
    check_node
    check_npm
    install_dependencies
    create_env_file
    check_postgres
    generate_prisma_client
    create_database
    push_schema
    install_trigger_cli
    
    echo
    echo "=========================================="
    print_success "Setup completed successfully!"
    echo "=========================================="
    echo
    echo "Next steps:"
    echo "1. Edit .env.local with your actual API keys and database credentials"
    echo "2. Start the development server: npm run dev"
    echo "3. Start Trigger.dev dev server: npx trigger.dev@beta dev"
    echo "4. Open http://localhost:3000 in your browser"
    echo
    echo "For more information, see the documentation:"
    echo "- README.md - Main documentation"
    echo "- API.md - API reference"
    echo "- DEVELOPMENT.md - Development guide"
    echo "- TROUBLESHOOTING.md - Common issues and solutions"
    echo
}

# Run main function
main "$@"
