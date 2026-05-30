#!/bin/bash

# Firebase Storage CORS Configuration Script
# This script configures CORS for Firebase Storage to allow uploads from localhost

echo "🔧 Configuring Firebase Storage CORS..."
echo ""

# Check if gsutil is installed
if ! command -v gsutil &> /dev/null; then
    echo "❌ Error: gsutil is not installed."
    echo ""
    echo "To install gsutil (Google Cloud SDK):"
    echo ""
    echo "macOS (via Homebrew):"
    echo "  brew install --cask google-cloud-sdk"
    echo ""
    echo "Linux/macOS (via install script):"
    echo "  curl https://sdk.cloud.google.com | bash"
    echo "  exec -l \$SHELL"
    echo ""
    echo "After installing, run this script again."
    exit 1
fi

# Get Firebase Storage bucket name
BUCKET_NAME="bayanihire.firebasestorage.app"

echo "📦 Applying CORS configuration to bucket: $BUCKET_NAME"
echo ""

# Apply CORS configuration
gsutil cors set storage.cors.json gs://$BUCKET_NAME

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ CORS configuration applied successfully!"
    echo ""
    echo "You can now upload from your allowed origins (see storage.cors.json — e.g. localhost:3003)."
else
    echo ""
    echo "❌ Failed to apply CORS configuration."
    echo ""
    echo "Make sure you're authenticated with Google Cloud:"
    echo "  gcloud auth login"
    echo ""
    echo "And that you have permission to modify the storage bucket."
fi
