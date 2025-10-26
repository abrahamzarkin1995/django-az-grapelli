-- VoIP App Database Schema

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    apple_id VARCHAR(255),
    google_id VARCHAR(255),
    country VARCHAR(3) NOT NULL,
    age SMALLINT NOT NULL CHECK (age >= 13 AND age <= 120),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
    risk_score DECIMAL(5,2) DEFAULT 0.00 CHECK (risk_score >= 0 AND risk_score <= 100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Devices table
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(20) NOT NULL CHECK (platform IN ('ios', 'android')),
    push_token VARCHAR(255),
    fingerprint VARCHAR(255) NOT NULL,
    is_jailbroken BOOLEAN DEFAULT false,
    last_seen TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Wallets table
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance_credits DECIMAL(10,2) DEFAULT 0.00 CHECK (balance_credits >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ledger table for all wallet transactions
CREATE TABLE ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('purchase', 'ad_grant', 'call_debit', 'adjustment', 'refund')),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    credits DECIMAL(10,2) NOT NULL,
    ext_ref VARCHAR(255), -- External reference (RevenueCat, ad network, etc.)
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions table
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id VARCHAR(100) NOT NULL,
    store VARCHAR(10) NOT NULL CHECK (store IN ('apple', 'google')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'paused')),
    renews_at TIMESTAMP,
    rc_entitlement_id VARCHAR(255), -- RevenueCat entitlement ID
    original_transaction_id TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Calls table
CREATE TABLE calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_e164 VARCHAR(20) NOT NULL, -- Destination number in E.164 format
    from_did VARCHAR(20), -- DID used (if any)
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP,
    duration_s INTEGER DEFAULT 0 CHECK (duration_s >= 0),
    cost_credits DECIMAL(10,4) DEFAULT 0.0000 CHECK (cost_credits >= 0),
    carrier VARCHAR(50),
    mos DECIMAL(3,2) CHECK (mos >= 1.0 AND mos <= 5.0), -- Mean Opinion Score
    disconnect_cause VARCHAR(20) DEFAULT 'completed' CHECK (disconnect_cause IN ('completed', 'failed', 'busy', 'no_answer', 'cancelled')),
    quality_metrics TEXT, -- JSON string with detailed metrics
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rates table for call pricing
CREATE TABLE rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prefix VARCHAR(10) UNIQUE NOT NULL, -- E.164 prefix
    country VARCHAR(3) NOT NULL,
    description VARCHAR(255) NOT NULL,
    price_per_min_usd DECIMAL(8,4) NOT NULL CHECK (price_per_min_usd >= 0),
    carrier VARCHAR(50),
    quality_score DECIMAL(5,2) DEFAULT 1.00 CHECK (quality_score >= 0 AND quality_score <= 1),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ad grants table
CREATE TABLE ad_grants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    network VARCHAR(50) NOT NULL, -- AdMob, ironSource, etc.
    placement_id VARCHAR(255) NOT NULL,
    value_credits DECIMAL(10,2) NOT NULL CHECK (value_credits > 0),
    ssv_token VARCHAR(255), -- Server-side verification token
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_apple_id ON users(apple_id) WHERE apple_id IS NOT NULL;
CREATE INDEX idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;
CREATE INDEX idx_devices_user_id ON devices(user_id);
CREATE INDEX idx_devices_fingerprint ON devices(fingerprint);
CREATE INDEX idx_wallets_user_id ON wallets(user_id);
CREATE INDEX idx_ledger_user_id ON ledger(user_id);
CREATE INDEX idx_ledger_created_at ON ledger(created_at);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_calls_user_id ON calls(user_id);
CREATE INDEX idx_calls_started_at ON calls(started_at);
CREATE INDEX idx_calls_to_e164 ON calls(to_e164);
CREATE INDEX idx_rates_prefix ON rates(prefix);
CREATE INDEX idx_rates_country ON rates(country);
CREATE INDEX idx_ad_grants_user_id ON ad_grants(user_id);
CREATE INDEX idx_ad_grants_created_at ON ad_grants(created_at);

-- Sample rate data
INSERT INTO rates (prefix, country, description, price_per_min_usd, carrier, quality_score) VALUES
('1', 'US', 'United States', 0.0150, 'telnyx', 0.95),
('44', 'GB', 'United Kingdom', 0.0250, 'telnyx', 0.92),
('33', 'FR', 'France', 0.0300, 'telnyx', 0.90),
('49', 'DE', 'Germany', 0.0280, 'telnyx', 0.93),
('81', 'JP', 'Japan', 0.0350, 'telnyx', 0.88),
('86', 'CN', 'China', 0.0200, 'telnyx', 0.85),
('91', 'IN', 'India', 0.0120, 'telnyx', 0.80),
('55', 'BR', 'Brazil', 0.0400, 'telnyx', 0.82),
('61', 'AU', 'Australia', 0.0450, 'telnyx', 0.89),
('27', 'ZA', 'South Africa', 0.0550, 'telnyx', 0.75);

-- Trigger to update updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rates_updated_at BEFORE UPDATE ON rates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
