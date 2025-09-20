#!/bin/bash

# Build script for askable app
set -e

echo "Building askable app..."

# Install dependencies
echo "Installing dependencies..."
npm install

# Build the app
echo "Building the app..."
npx turbo run build --filter=askable

echo "Build completed successfully!"
