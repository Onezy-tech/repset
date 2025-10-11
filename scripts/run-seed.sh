#!/bin/bash

# Script to run the pricing plans seed
echo "🌱 Running pricing plans seed..."

# Run the seed script
npm run db:seed-plans

echo "✅ Pricing plans seed completed!"
echo ""
echo "📋 What was updated:"
echo "   ✓ Trial days: Launch (90), Scale (180), Dominate (180)"
echo "   ✓ Yearly billing set as default"
echo "   ✓ Savings calculations added"
echo "   ✓ Database seed data created"
echo ""
echo "🚀 You can now test the updated pricing page!"