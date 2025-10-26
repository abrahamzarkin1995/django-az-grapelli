# VoIP Calling App Backend

A comprehensive Node.js/TypeScript backend for a VoIP calling application with WebRTC support, built using NestJS.

## Features

### Core MVP Features (6-8 weeks)
- ✅ **Authentication**: Email/Apple/Google sign-in with device binding
- ✅ **Wallet System**: Credit-based payments with IAP and rewarded ads
- ✅ **Call Engine**: WebRTC signaling with SIP over WebSocket support
- ✅ **Rate Management**: International calling rates with LCR routing
- ✅ **Quality Monitoring**: Call quality metrics and MOS scoring
- ✅ **Subscription Management**: Premium tiers with RevenueCat integration
- ✅ **Anti-Fraud**: Velocity limits and device fingerprinting

### Architecture

```
├── src/
│   ├── auth/           # Authentication & user management
│   ├── wallet/         # Credits, subscriptions, ad rewards
│   ├── calls/          # Call management and routing
│   ├── rates/          # International calling rates
│   ├── websocket/      # SIP signaling over WebSocket
│   ├── database/       # Database configuration
│   └── common/         # Shared utilities and guards
```

## Tech Stack

- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with OAuth (Google/Apple)
- **Real-time**: Socket.IO for WebRTC signaling
- **Validation**: class-validator for DTOs
- **Documentation**: Auto-generated OpenAPI/Swagger

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis (for caching and sessions)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd voip-app-backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Set up the database
psql -d your_database < database/schema.sql

# Start the development server
npm run dev
```

### Environment Configuration

Key environment variables to configure:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your-password
DB_NAME=voip_app

# JWT Secret
JWT_SECRET=your-secret-key

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
APPLE_CLIENT_ID=your-apple-client-id

# Carrier Configuration (Telnyx/Twilio)
TELNYX_API_KEY=your-telnyx-key
TWILIO_ACCOUNT_SID=your-twilio-sid

# RevenueCat (for IAP)
REVENUECAT_API_KEY=your-revenuecat-key

# TURN Servers
TURN_SERVER_URL=turn:your-server.com:3478
TURN_USERNAME=username
TURN_PASSWORD=password
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Email login
- `POST /auth/exchange` - Exchange OAuth token
- `GET /auth/profile` - Get user profile

### Wallet & Credits
- `GET /wallet/balance` - Get credit balance
- `GET /wallet/history` - Transaction history
- `POST /wallet/purchase/verify` - Verify IAP purchase
- `POST /wallet/redeem-ad` - Redeem ad rewards

### Calls
- `POST /calls/dial` - Initiate call
- `POST /calls/end` - End call and calculate cost
- `GET /calls/history` - Call history
- `GET /calls/stats` - Call statistics

### Rates
- `GET /rates/lookup?e164=+1234567890` - Look up rate for number
- `GET /rates/countries` - Browse all countries
- `GET /rates/search?query=france` - Search rates

## WebSocket Events (SIP Signaling)

Connect to `/sip` namespace:

### Client → Server
- `sip-register` - Register SIP client
- `sip-invite` - Initiate call
- `sip-bye` - End call
- `webrtc-offer` - WebRTC offer
- `webrtc-ice-candidate` - ICE candidate

### Server → Client  
- `sip-registered` - Registration confirmation
- `sip-progress` - Call progress events
- `sip-answered` - Call answered
- `webrtc-answer` - WebRTC answer

## Database Schema

The application uses PostgreSQL with the following main entities:

- **users** - User accounts and profiles
- **devices** - Device registration and fingerprinting
- **wallets** - Credit balances
- **ledger** - All financial transactions
- **calls** - Call records and quality metrics
- **rates** - International calling rates
- **subscriptions** - Premium subscriptions
- **ad_grants** - Rewarded ad completions

## Security & Compliance

### Anti-Fraud Measures
- Daily call limits for new users
- Velocity limits (max 1 call per 10 seconds)
- Device fingerprinting and jailbreak detection
- Server-side verification for ad rewards
- Risk scoring for suspicious behavior

### Privacy & Legal
- STIR/SHAKEN support via carrier partners
- Legal caller ID privacy options
- No "fake number" functionality
- GDPR/CCPA compliant data handling
- Call detail record retention for legal compliance

## Deployment

### Docker Deployment
```bash
# Build the application
npm run build

# Create production image
docker build -t voip-app-backend .

# Run with environment variables
docker run -p 3000:3000 --env-file .env voip-app-backend
```

### Kubernetes
See `k8s/` directory for Kubernetes deployment manifests.

## Monitoring & Analytics

- **Health Checks**: `/health` endpoint
- **Metrics**: Prometheus metrics at `/metrics`
- **Logging**: Structured JSON logs with correlation IDs
- **Error Tracking**: Sentry integration for crash reporting
- **Call Quality**: MOS scoring and quality dashboards

## Development

### Code Structure

```typescript
// Example service implementation
@Injectable()
export class CallsService {
  async initiateCall(userId: string, dialCallDto: DialCallDto) {
    // Rate lookup and balance check
    // Anti-fraud validation
    // SIP credential generation
    // WebRTC ICE server configuration
  }
}
```

### Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## License

MIT License - see LICENSE file for details.

## Support

For technical support or questions:
- Create an issue in the repository
- Email: support@yourapp.com
