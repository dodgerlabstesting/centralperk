# 🔐 Security Monitoring & Alert System

## Overview

The Central Perk Cafe system includes a comprehensive security monitoring system that detects suspicious activities and sends consolidated attack reports via email to designated security personnel.

## 🚨 Security Event Types

The system monitors and logs the following security events:

### Authentication Events
- `INVALID_AUTH_ATTEMPT` - Failed login attempts
- `BRUTE_FORCE_ATTEMPT` - Rate limit exceeded on login
- `SUSPICIOUS_INPUT` - Malformed or suspicious input data

### Attack Detection
- `SQL_INJECTION_ATTEMPT` - SQL injection patterns detected
- `XSS_ATTEMPT` - Cross-site scripting attempts
- `SUSPICIOUS_USER_AGENT` - Unusual user agent strings
- `LARGE_PAYLOAD` - Oversized request payloads

### System Events
- `RATE_LIMIT_EXCEEDED` - General rate limiting
- `UNUSUAL_TRAFFIC_PATTERN` - Abnormal traffic patterns

## 📧 Email Notification System

### Configuration

Add security notification emails to your `.env` file:

```bash
SECURITY_NOTIFICATION_EMAILS=security@yourcompany.com,admin@yourcompany.com,it@yourcompany.com
```

### Alert Types

#### 1. Immediate Alerts (High/Critical Severity)
- Sent immediately when detected
- Include detailed event information
- Examples: SQL injection attempts, brute force attacks

#### 2. Consolidated Reports
- Sent when activity thresholds are exceeded
- Include summary of all events in the last hour
- Examples: 10+ events or 3+ high severity events

### Email Content

#### Immediate Alert Format:
```
🚨 CRITICAL SECURITY ALERT: SQL_INJECTION_ATTEMPT

Event Details:
- Type: SQL_INJECTION_ATTEMPT
- Severity: high
- Time: 2025-09-10T10:30:00.000Z
- IP Address: 192.168.1.100
- Endpoint: /api/login
- Method: POST

Additional Details:
- detectedIn: url
- urlPattern: \bunion|select\b
- fullUrl: /api/login?user=' OR '1'='1
```

#### Consolidated Report Format:
```
🛡️ Security Activity Report

Report Period: 2025-09-10T09:30:00.000Z - 2025-09-10T10:30:00.000Z
Total Events: 15

Events by Type:
- INVALID_AUTH_ATTEMPT: 8 events
- SQL_INJECTION_ATTEMPT: 4 events
- XSS_ATTEMPT: 3 events

Top Suspicious IPs:
- 192.168.1.100: 6 events
- 10.0.0.50: 4 events
- 172.16.0.25: 3 events

Recent Critical Events:
- SQL_INJECTION_ATTEMPT - 2025-09-10T10:25:00.000Z | IP: 192.168.1.100
- BRUTE_FORCE_ATTEMPT - 2025-09-10T10:20:00.000Z | IP: 10.0.0.50
```

## 🔍 Detection Patterns

### SQL Injection Detection
```javascript
Patterns detected:
- UNION SELECT statements
- OR 1=1 conditions
- Comment markers (--)
- Stacked queries (;)
- Tautology conditions
```

### XSS Detection
```javascript
Patterns detected:
- <script> tags
- javascript: protocols
- onload/onerror handlers
- <iframe> and <object> tags
```

### Suspicious User Agents
```javascript
Blocked patterns:
- Empty user agents
- Known security tools (sqlmap, nikto, burpsuite)
- Automated scanners (acunetix, nessus)
```

## ⚙️ Configuration Options

### Rate Limiting Thresholds
```typescript
const RATE_LIMITS = {
  login: { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5 per 15min
  otp: { maxRequests: 3, windowMs: 5 * 60 * 1000 },    // 3 per 5min
  api: { maxRequests: 100, windowMs: 15 * 60 * 1000 }  // 100 per 15min
};
```

### Consolidated Report Triggers
- **10+ total events** in the last hour
- **3+ high severity events** in the last hour

### Severity Levels
- `low` - Minor issues (validation failures)
- `medium` - Potential threats (suspicious patterns)
- `high` - Confirmed attacks (SQL injection, XSS)
- `critical` - Severe threats requiring immediate attention

## 📊 Monitoring Dashboard

### Real-time Metrics
- Events per minute/hour
- Top attacking IPs
- Most common attack types
- Geographic distribution

### Historical Analysis
- Attack trends over time
- Seasonal patterns
- Most vulnerable endpoints

## 🛠️ Testing Security Monitoring

### Test Commands

```bash
# Test SQL injection detection
curl "http://localhost:3000/api/login" \
  -d "username=admin' OR '1'='1&password=test"

# Test XSS detection
curl "http://localhost:3000/api/login" \
  -H "User-Agent: <script>alert('xss')</script>"

# Test rate limiting
for i in {1..6}; do
  curl -X POST http://localhost:3000/api/login \
    -d "username=test&password=test"
done

# Test suspicious user agent
curl "http://localhost:3000/api/login" \
  -H "User-Agent: sqlmap/1.5.5"
```

### Expected Results

1. **SQL Injection Test**: Should trigger `SQL_INJECTION_ATTEMPT` event
2. **XSS Test**: Should trigger `XSS_ATTEMPT` event
3. **Rate Limiting Test**: 6th request should be blocked with 429 status
4. **User Agent Test**: Should trigger `SUSPICIOUS_USER_AGENT` event

## 🚀 Production Deployment

### Additional Security Measures

1. **SMTP Configuration**
   - Use dedicated SMTP service (SendGrid, AWS SES)
   - Enable SPF/DKIM/DMARC records
   - Monitor email delivery rates

2. **Log Aggregation**
   - Use ELK stack or similar for log analysis
   - Set up alerts for security events
   - Regular log rotation and archiving

3. **Network Security**
   - Configure Web Application Firewall (WAF)
   - Set up intrusion detection systems
   - Regular security audits

4. **Database Security**
   - Enable database auditing
   - Regular backup verification
   - Connection encryption

## 📞 Response Procedures

### Immediate Response (Critical Alerts)
1. **Isolate affected systems**
2. **Block malicious IPs**
3. **Review recent changes**
4. **Notify security team**
5. **Document incident**

### Investigation Process
1. **Analyze attack patterns**
2. **Review access logs**
3. **Check for data breaches**
4. **Update security rules**
5. **Implement fixes**

### Prevention Measures
1. **Update detection patterns**
2. **Strengthen authentication**
3. **Implement additional controls**
4. **User education and training**

## 📈 Metrics & KPIs

### Security Metrics
- Number of blocked attacks
- Response time to alerts
- False positive rate
- Mean time to detect (MTTD)
- Mean time to respond (MTTR)

### Business Impact
- System availability percentage
- User experience impact
- Cost of security incidents
- Compliance status

---

## 📧 Contact Information

For security-related inquiries or to report suspicious activities:

- **Security Team**: security@centralperk.com
- **Emergency**: +1-800-SECURITY
- **Documentation**: https://security.centralperk.com

---

*This security monitoring system helps protect the Central Perk Cafe platform from various cyber threats while providing timely alerts to security personnel.*
