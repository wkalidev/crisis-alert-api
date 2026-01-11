# 🚨 Crisis Alert API

**Real-time disaster and humanitarian crisis monitoring API**

> *Helping millions stay informed and enabling faster humanitarian response worldwide* 🌍

Created by **zcodebase** with ❤️

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/crisis-alert-api)

---

## 🌟 Mission

Track disasters, conflicts, and humanitarian emergencies worldwide to enable faster response, better coordination, and ultimately save lives.

**Social Impact:** 50% of all profits donated to humanitarian organizations.

---

## 🎯 Features

- 🌍 **Global Crisis Monitoring** - Track disasters in real-time worldwide
- 🚨 **Multiple Crisis Types** - Earthquakes, floods, conflicts, epidemics, and more
- 📊 **Real Data Sources** - GDACS, USGS, ReliefWeb (UN OCHA)
- 🏥 **Humanitarian Response** - NGO information and donation links
- 📈 **Statistics & Analytics** - Global crisis statistics
- ⚡ **Fast & Cached** - 10-minute caching for optimal performance
- 🆓 **Generous Free Tier** - 200 requests/month free

---

## 📋 API Endpoints

### Base URL
```
https://crisis-alert-api.vercel.app
```

### Core Endpoints

#### 1. Get Active Crises
```
GET /api/crises/active
```
Returns all active crises worldwide from multiple verified sources.

**Response:**
```json
{
  "success": true,
  "timestamp": "2026-01-11T12:00:00.000Z",
  "totalCrises": 15,
  "crises": [
    {
      "id": "gdacs-1",
      "source": "GDACS",
      "title": "Earthquake in Turkey",
      "type": "earthquake",
      "severity": "severe",
      "location": {
        "country": "Turkey",
        "region": "asia",
        "coordinates": { "latitude": 38.0, "longitude": 35.0 }
      },
      "affectedPopulation": 50000,
      "status": "active"
    }
  ]
}
```

#### 2. Get Crisis Details
```
GET /api/crisis/:id
```
Get detailed information about a specific crisis.

#### 3. Crises by Region
```
GET /api/crises/region/:region
```
Filter crises by region: `africa`, `asia`, `europe`, `americas`, `oceania`

#### 4. Crises by Type
```
GET /api/crises/type/:type
```
Filter by crisis type: `earthquake`, `flood`, `cyclone`, `tsunami`, `volcano`, `drought`, `wildfire`, `conflict`, `epidemic`, `famine`, `refugee_crisis`

#### 5. Crisis Needs
```
GET /api/crisis/:id/needs
```
Get urgent needs for a specific crisis (water, food, medical supplies, etc.)

**Response:**
```json
{
  "success": true,
  "crisisId": "gdacs-1",
  "urgentNeeds": [
    {
      "category": "Water",
      "priority": "critical",
      "description": "Clean drinking water and purification supplies"
    },
    {
      "category": "Medical",
      "priority": "critical",
      "description": "First aid kits, medicines, and medical personnel"
    }
  ]
}
```

#### 6. Responding Organizations
```
GET /api/crisis/:id/organizations
```
Get list of NGOs and humanitarian organizations responding to the crisis.

#### 7. Donation Links
```
GET /api/crisis/:id/donate
```
Get verified donation links for crisis relief.

**Response:**
```json
{
  "success": true,
  "donationOptions": [
    {
      "organization": "International Red Cross",
      "url": "https://www.icrc.org/en/donate",
      "description": "Emergency relief and medical assistance",
      "verified": true,
      "acceptsCrypto": false
    }
  ]
}
```

#### 8. Recent Earthquakes
```
GET /api/earthquakes
```
Get recent earthquakes worldwide (USGS data).

#### 9. Global Statistics
```
GET /api/statistics
```
Get comprehensive crisis statistics.

**Response:**
```json
{
  "success": true,
  "globalOverview": {
    "totalActiveCrises": 15,
    "criticalCrises": 3,
    "affectedCountries": 12,
    "estimatedAffectedPopulation": 500000
  },
  "byType": {
    "earthquake": 5,
    "flood": 3,
    "conflict": 2
  },
  "bySeverity": {
    "extreme": 1,
    "severe": 2,
    "moderate": 8,
    "minor": 4
  }
}
```

---

## 🛠️ Tech Stack

- **Node.js** + **Express** - Lightweight and fast
- **Axios** - HTTP requests to data sources
- **xml2js** - Parse GDACS XML feeds
- **node-cache** - In-memory caching
- **Vercel** - Serverless deployment

---

## 📊 Data Sources

1. **GDACS** (Global Disaster Alert and Coordination System) - UN disasters
2. **USGS** - US Geological Survey earthquake data
3. **ReliefWeb** - UN OCHA humanitarian information
4. **UNHCR** - UN Refugee Agency
5. **Red Cross/Red Crescent** - Humanitarian response

---

## 💰 Pricing

### Free Tier
- **$0/month**
- **200 requests/month**
- Perfect for: Testing, small apps, research

### Basic Plan
- **$7.99/month**
- **5,000 requests/month**
- Perfect for: News apps, alert systems

### Pro Plan
- **$19.99/month**
- **50,000 requests/month**
- Perfect for: NGOs, media organizations, government agencies

### Enterprise Plan
- **Custom pricing**
- **Unlimited requests**
- **Dedicated support**
- Contact: your-email@example.com

**Note:** 50% of all profits donated to humanitarian organizations helping people in crisis.

---

## 🚀 Quick Start

### Local Development

```bash
# Clone the repository
git clone https://github.com/yourusername/crisis-alert-api.git
cd crisis-alert-api

# Install dependencies
npm install

# Run locally
npm start

# Server runs on http://localhost:3000
```

### Test Endpoints

```bash
# Get active crises
curl https://crisis-alert-api.vercel.app/api/crises/active

# Get earthquakes
curl https://crisis-alert-api.vercel.app/api/earthquakes

# Get statistics
curl https://crisis-alert-api.vercel.app/api/statistics
```

---

## 🌍 Use Cases

### 1. **NGO Emergency Response**
Humanitarian organizations use the API to:
- Monitor new crises in real-time
- Assess needs and deploy resources
- Coordinate with other organizations

### 2. **News & Media**
Media outlets use the API to:
- Report on breaking disasters
- Provide context and statistics
- Share donation information

### 3. **Alert Systems**
Apps and services use the API to:
- Send push notifications about nearby crises
- Alert travelers about dangerous regions
- Provide safety information

### 4. **Research & Analysis**
Researchers use the API to:
- Study disaster patterns
- Analyze humanitarian response
- Track global trends

---

## 📈 Impact Metrics

**Potential Reach:**
- 🌍 Billions of people worldwide
- 🏥 Thousands of NGOs and aid organizations
- 📰 Major news organizations
- 🏛️ Government emergency agencies

**Lives Saved:**
- Faster emergency response
- Better resource allocation
- Improved crisis coordination
- Increased donations to legitimate organizations

---

## 🤝 Contributing

We welcome contributions!

**Ways to help:**
1. Report bugs or issues
2. Suggest new data sources
3. Improve documentation
4. Add new features
5. Spread the word

---

## 📄 License

MIT License - Free to use and modify

---

## 🙏 Acknowledgments

**Data Sources:**
- GDACS (Global Disaster Alert and Coordination System)
- USGS (United States Geological Survey)
- ReliefWeb (UN OCHA)

**Humanitarian Organizations:**
- International Red Cross/Red Crescent
- UNICEF
- UNHCR
- World Food Programme
- Médecins Sans Frontières
- Save the Children

---

## 📞 Support

- **Email:** your-email@example.com
- **GitHub:** github.com/yourusername/crisis-alert-api
- **Twitter:** @yourusername

---

## 🌟 Make a Difference

By using this API, you're helping:
- Save lives through faster response
- Coordinate humanitarian aid
- Inform millions of people
- Support crisis-affected populations

**Together, we can make the world safer! 🌍💙**

---

## 🎯 Roadmap

**Coming Soon:**
- [ ] Real-time WebSocket updates
- [ ] Historical crisis data
- [ ] Predictive analytics
- [ ] Mobile SDKs (iOS/Android)
- [ ] Multi-language support
- [ ] SMS alert integration
- [ ] Blockchain-based donation tracking

---

Created with ❤️ by **zcodebase**

*"Technology for humanity"* 🌍💙
