#!/bin/bash

# AI Debate System Setup Script
# Automatically sets up the project for development

echo "🤖 AI Debate System Setup"
echo "===================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js ist nicht installiert. Bitte installiere Node.js 20 oder höher."
    echo "   Download: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "⚠️  Node.js Version ist zu alt. Mindestens Version 18 erforderlich."
    echo "   Aktuelle Version: $(node --version)"
    echo "   Download: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js Version: $(node --version)"

# Install backend dependencies
echo ""
echo "📦 Installing backend dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Fehler beim Installieren der Backend Dependencies"
    exit 1
fi

# Install frontend dependencies
echo ""
echo "📦 Installing frontend dependencies..."
npm run install:client

if [ $? -ne 0 ]; then
    echo "❌ Fehler beim Installieren der Frontend Dependencies"
    exit 1
fi

# Create config file if it doesn't exist
if [ ! -f "config.js" ]; then
    echo ""
    echo "📝 Creating config.js from template..."
    cp config.example.js config.js
    echo "⚠️  WICHTIG: Bitte füge deinen OpenAI API-Key in config.js ein!"
fi

# Create public/audio directory
echo ""
echo "📁 Creating audio directory..."
mkdir -p public/audio

# Set executable permissions for scripts
chmod +x setup.sh

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Bearbeite config.js und füge deinen OpenAI API-Key ein"
echo "2. Starte den Development Server mit: npm run dev"
echo "3. Öffne http://localhost:5173 in deinem Browser"
echo ""
echo "📚 Weitere Informationen in der README.md"
echo ""
echo "🤖 is ready to save the digital universe!"
