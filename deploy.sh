#!/bin/bash

# Deploy script for SeniorCoderz Dashboard
# Usage: sh deploy.sh --dev or sh deploy.sh --prod

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check if required commands exist
if ! command_exists npm; then
    print_error "npm is not installed. Please install Node.js and npm."
    exit 1
fi

if ! command_exists firebase; then
    print_error "Firebase CLI is not installed. Please install it with: npm install -g firebase-tools"
    exit 1
fi

# Parse command line arguments
if [ "$1" = "--dev" ]; then
    ENVIRONMENT="development"
    FIREBASE_PROJECT="seniorcoderz-develop"
    HOSTING_SITE="seniorcoderz-develop-school"
    print_status "Deploying to DEVELOPMENT environment..."
elif [ "$1" = "--prod" ]; then
    ENVIRONMENT="production"
    FIREBASE_PROJECT="seniorcoderz"
    HOSTING_SITE="seniorcoderz-school"
    print_status "Deploying to PRODUCTION environment..."
else
    print_error "Invalid argument. Usage: sh deploy.sh --dev or sh deploy.sh --prod"
    exit 1
fi

# Check if we're logged in to Firebase
if ! firebase projects:list >/dev/null 2>&1; then
    print_error "Not logged in to Firebase. Please run: firebase login"
    exit 1
fi

# Switch to the correct Firebase project
print_status "Switching to Firebase project: $FIREBASE_PROJECT"
firebase use $FIREBASE_PROJECT

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    print_status "Installing dependencies..."
    npm install
fi

# Build the project
print_status "Building the project for $ENVIRONMENT environment..."
if [ "$ENVIRONMENT" = "development" ]; then
    # For development, use the build:dev script which loads .env.development
    print_status "Using development build script (loads .env.development)..."
    npm run build:dev
else
    # For production, use the build:prod script which loads .env.production
    print_status "Using production build script (loads .env.production)..."
    npm run build:prod
fi

# Check if build was successful
if [ ! -d "dist" ]; then
    print_error "Build failed. dist directory not found."
    exit 1
fi

# Deploy to Firebase Hosting
print_status "Deploying to Firebase Hosting..."
firebase deploy --only hosting:$HOSTING_SITE

print_status "Deployment completed successfully!"
print_status "Site URL: https://$FIREBASE_PROJECT.web.app"
