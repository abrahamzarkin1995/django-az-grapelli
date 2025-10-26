# API Documentation

## Base URL
```
https://api.voipapp.com/v1
```

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "country": "US",
  "age": 25
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "country": "US",
    "status": "active",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Exchange OAuth Token
```http
POST /auth/exchange
Content-Type: application/json

{
  "provider": "google",
  "token": "oauth_token_here",
  "deviceInfo": {
    "platform": "ios",
    "fingerprint": "device_fingerprint",
    "pushToken": "push_token"
  }
}
```

### Wallet Operations

#### Get Balance
```http
GET /wallet/balance
Authorization: Bearer <token>
```

**Response:**
```json
{
  "balance_credits": 150.50,
  "updated_at": "2024-01-01T00:00:00Z"
}
```

#### Purchase Credits
```http
POST /wallet/purchase/verify
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 9.99,
  "transactionId": "store_transaction_id",
  "productId": "credits_999",
  "receipt": "base64_encoded_receipt"
}
```

#### Redeem Ad Reward
```http
POST /wallet/redeem-ad
Authorization: Bearer <token>
Content-Type: application/json

{
  "network": "admob",
  "placementId": "ca-app-pub-123/456",
  "credits": 10,
  "ssvToken": "server_side_verification_token"
}
```

### Call Operations

#### Initiate Call
```http
POST /calls/dial
Authorization: Bearer <token>
Content-Type: application/json

{
  "to_e164": "+15551234567",
  "from_did": "+15559876543"
}
```

**Response:**
```json
{
  "call_id": "call_123e4567-e89b-12d3-a456-426614174000",
  "sip_credentials": {
    "sip_uri": "sip:+15551234567@sip.telnyx.com",
    "username": "user_call_123",
    "password": "temp_password",
    "realm": "sip.telnyx.com",
    "websocket_url": "wss://sip.telnyx.com/ws"
  },
  "ice_servers": [
    {
      "urls": "stun:stun.l.google.com:19302"
    },
    {
      "urls": "turn:turn.example.com:3478",
      "username": "turnuser",
      "credential": "turnpass"
    }
  ],
  "estimated_cost_per_min": 1.5
}
```

#### End Call
```http
POST /calls/end
Authorization: Bearer <token>
Content-Type: application/json

{
  "call_id": "call_123e4567-e89b-12d3-a456-426614174000",
  "duration_s": 185,
  "mos": 4.2,
  "disconnect_cause": "completed",
  "quality_metrics": "{\"packetLoss\": 0.1, \"jitter\": 12, \"rtt\": 45}"
}
```

#### Get Call History
```http
GET /calls/history?limit=20
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "call_123e4567-e89b-12d3-a456-426614174000",
    "to_e164": "+15551234567",
    "started_at": "2024-01-01T12:00:00Z",
    "ended_at": "2024-01-01T12:03:05Z",
    "duration_s": 185,
    "cost_credits": 4.63,
    "disconnect_cause": "completed",
    "mos": 4.2
  }
]
```

### Rate Lookup

#### Look Up Rate for Number
```http
GET /rates/lookup?e164=+15551234567
Authorization: Bearer <token>
```

**Response:**
```json
{
  "prefix": "1",
  "country": "US",
  "description": "United States",
  "price_per_min_usd": 0.015,
  "carrier": "telnyx",
  "quality_score": 0.95
}
```

#### Browse Countries
```http
GET /rates/countries
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "country": "US",
    "description": "United States",
    "rates": [
      {
        "prefix": "1",
        "price_per_min_usd": 0.015
      }
    ]
  }
]
```

## WebSocket Events

Connect to the `/sip` namespace for real-time signaling:

```javascript
const socket = io('wss://api.voipapp.com/sip', {
  auth: {
    token: 'your_jwt_token'
  }
});
```

### Client to Server Events

#### SIP Registration
```javascript
socket.emit('sip-register', {
  username: 'user123',
  realm: 'sip.telnyx.com'
});
```

#### Initiate Call
```javascript
socket.emit('sip-invite', {
  callId: 'call_123',
  destination: '+15551234567',
  sdp: 'v=0...' // SDP offer
});
```

#### WebRTC Offer
```javascript
socket.emit('webrtc-offer', {
  callId: 'call_123',
  sdp: {
    type: 'offer',
    sdp: 'v=0...'
  }
});
```

### Server to Client Events

#### Registration Response
```javascript
socket.on('sip-registered', (data) => {
  // { success: true, expires: 3600 }
});
```

#### Call Progress
```javascript
socket.on('sip-progress', (data) => {
  // { callId: 'call_123', status: 'ringing' }
});
```

#### Call Answered
```javascript
socket.on('sip-answered', (data) => {
  // { callId: 'call_123', sdp: 'v=0...', status: 'connected' }
});
```

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 400  | Bad Request | Invalid input data |
| 401  | Unauthorized | Missing or invalid token |
| 403  | Forbidden | Insufficient credits or suspended account |
| 404  | Not Found | Resource not found |
| 429  | Too Many Requests | Rate limit exceeded |
| 500  | Internal Server Error | Server error |

## Rate Limits

- Authentication: 10 requests per minute per IP
- Call initiation: 1 call per 10 seconds per user
- Ad redemption: 5 per day per user
- API calls: 1000 per hour per user

## Webhooks

### RevenueCat Webhook
```http
POST /wallet/rc-webhook
Content-Type: application/json

{
  "event": {
    "type": "INITIAL_PURCHASE",
    "app_user_id": "user_123",
    "product_id": "premium_monthly",
    "transaction_id": "GPA.1234-5678-9012-34567"
  }
}
```
