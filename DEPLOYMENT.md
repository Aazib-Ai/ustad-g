# Ustad G — Deployment

> For the complete deployment guide, see [docs/deployment.md](docs/deployment.md).

## Quick Start

```bash
# Clone and install
git clone https://github.com/your-org/ustad-g.git && cd ustad-g
cd apps/mobile && npm install

# Set up environment
cp ../../.env.example .env  # Fill in values

# Start Supabase locally
cd ../supabase && supabase start && supabase db push

# Start mobile app
cd ../mobile && npx expo start
```
