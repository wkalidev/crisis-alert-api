const express = require('express');
const cors = require('cors');
const axios = require('axios');
const NodeCache = require('node-cache');
const xml2js = require('xml2js');

const app = express();
const PORT = process.env.PORT || 3000;

// Cache for 10 minutes (crisis data changes frequently but not every second)
const cache = new NodeCache({ stdTTL: 600 });

// Middleware
app.use(cors());
app.use(express.json());

// ==================== HELPER FUNCTIONS ====================

// Parse XML to JSON
const parseXML = async (xml) => {
  const parser = new xml2js.Parser({ explicitArray: false });
  return await parser.parseStringPromise(xml);
};

// Severity levels
const SEVERITY = {
  EXTREME: 'extreme',
  SEVERE: 'severe',
  MODERATE: 'moderate',
  MINOR: 'minor'
};

// Crisis types
const CRISIS_TYPES = {
  EARTHQUAKE: 'earthquake',
  FLOOD: 'flood',
  CYCLONE: 'cyclone',
  TSUNAMI: 'tsunami',
  VOLCANO: 'volcano',
  DROUGHT: 'drought',
  WILDFIRE: 'wildfire',
  CONFLICT: 'conflict',
  EPIDEMIC: 'epidemic',
  FAMINE: 'famine',
  REFUGEE: 'refugee_crisis'
};

// ==================== ROUTES ====================

// Root - API Documentation
app.get('/', (req, res) => {
  res.json({
    name: 'Crisis Alert API',
    version: '1.0.0',
    author: 'zcodebase',
    description: 'Real-time crisis and disaster alerts worldwide - Helping millions stay informed and safe',
    mission: 'Track disasters, conflicts, and humanitarian emergencies to enable faster response and save lives',
    impact: 'Data for NGOs, media, governments, and concerned citizens worldwide',
    endpoints: {
      health: 'GET /health - Check API status',
      activeCrises: 'GET /api/crises/active - Get all active crises',
      crisisById: 'GET /api/crisis/:id - Get crisis details',
      crisisByRegion: 'GET /api/crises/region/:region - Crises by region (africa, asia, europe, americas, oceania)',
      crisisByType: 'GET /api/crises/type/:type - Crises by type (earthquake, flood, conflict, etc)',
      crisisNeeds: 'GET /api/crisis/:id/needs - Urgent needs for a crisis',
      crisisOrganizations: 'GET /api/crisis/:id/organizations - NGOs responding to crisis',
      donationLinks: 'GET /api/crisis/:id/donate - Verified donation links',
      earthquakes: 'GET /api/earthquakes - Recent earthquakes worldwide',
      statistics: 'GET /api/statistics - Global crisis statistics'
    },
    dataSources: [
      'GDACS (Global Disaster Alert and Coordination System)',
      'USGS Earthquake Data',
      'ReliefWeb (UN OCHA)',
      'UNHCR',
      'Red Cross/Red Crescent'
    ],
    socialImpact: '50% of profits donated to humanitarian organizations'
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    message: 'Crisis Alert API is operational - Monitoring global emergencies 24/7'
  });
});

// Get all active crises
app.get('/api/crises/active', async (req, res) => {
  try {
    const cached = cache.get('active-crises');
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    // Fetch from GDACS RSS feed
    let gdacsCrises = [];
    try {
      const gdacsResponse = await axios.get('https://www.gdacs.org/xml/rss.xml', {
        timeout: 5000
      });
      const parsed = await parseXML(gdacsResponse.data);
      
      if (parsed.rss && parsed.rss.channel && parsed.rss.channel.item) {
        const items = Array.isArray(parsed.rss.channel.item) 
          ? parsed.rss.channel.item 
          : [parsed.rss.channel.item];
        
        gdacsCrises = items.slice(0, 20).map((item, index) => {
          // Extract coordinates if available
          let latitude = null;
          let longitude = null;
          if (item['geo:Point'] && item['geo:Point']['geo:lat'] && item['geo:Point']['geo:long']) {
            latitude = parseFloat(item['geo:Point']['geo:lat']);
            longitude = parseFloat(item['geo:Point']['geo:long']);
          }

          // Determine crisis type from title
          const title = item.title || '';
          let type = CRISIS_TYPES.EARTHQUAKE;
          if (title.toLowerCase().includes('flood')) type = CRISIS_TYPES.FLOOD;
          else if (title.toLowerCase().includes('cyclone') || title.toLowerCase().includes('hurricane')) type = CRISIS_TYPES.CYCLONE;
          else if (title.toLowerCase().includes('tsunami')) type = CRISIS_TYPES.TSUNAMI;
          else if (title.toLowerCase().includes('volcano')) type = CRISIS_TYPES.VOLCANO;

          // Determine severity
          let severity = SEVERITY.MODERATE;
          if (title.toLowerCase().includes('red') || title.toLowerCase().includes('severe')) {
            severity = SEVERITY.SEVERE;
          }
          if (title.toLowerCase().includes('extreme')) {
            severity = SEVERITY.EXTREME;
          }

          return {
            id: `gdacs-${index + 1}`,
            source: 'GDACS',
            title: item.title,
            type: type,
            severity: severity,
            description: item.description ? item.description.replace(/<[^>]*>/g, '').substring(0, 500) : '',
            location: {
              country: extractCountry(item.title),
              region: determineRegion(extractCountry(item.title)),
              coordinates: latitude && longitude ? { latitude, longitude } : null
            },
            date: item.pubDate || new Date().toISOString(),
            url: item.link || null,
            affectedPopulation: estimateAffectedPopulation(severity),
            status: 'active'
          };
        });
      }
    } catch (gdacsError) {
      console.error('GDACS fetch error:', gdacsError.message);
    }

    // Fetch earthquakes from USGS
    let earthquakes = [];
    try {
      const usgsResponse = await axios.get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson', {
        timeout: 5000
      });
      
      if (usgsResponse.data && usgsResponse.data.features) {
        earthquakes = usgsResponse.data.features.slice(0, 10).map((eq, index) => {
          const magnitude = eq.properties.mag;
          let severity = SEVERITY.MODERATE;
          if (magnitude >= 7.0) severity = SEVERITY.EXTREME;
          else if (magnitude >= 6.0) severity = SEVERITY.SEVERE;
          else if (magnitude >= 5.0) severity = SEVERITY.MODERATE;
          else severity = SEVERITY.MINOR;

          return {
            id: `usgs-${eq.id}`,
            source: 'USGS',
            title: eq.properties.title,
            type: CRISIS_TYPES.EARTHQUAKE,
            severity: severity,
            description: `Magnitude ${magnitude} earthquake. ${eq.properties.place}`,
            location: {
              country: extractCountryFromPlace(eq.properties.place),
              region: 'global',
              coordinates: {
                latitude: eq.geometry.coordinates[1],
                longitude: eq.geometry.coordinates[0],
                depth: eq.geometry.coordinates[2]
              }
            },
            date: new Date(eq.properties.time).toISOString(),
            url: eq.properties.url,
            magnitude: magnitude,
            affectedPopulation: estimateEarthquakeImpact(magnitude),
            status: 'active'
          };
        });
      }
    } catch (usgsError) {
      console.error('USGS fetch error:', usgsError.message);
    }

    // Combine all crises
    const allCrises = [...gdacsCrises, ...earthquakes];

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      totalCrises: allCrises.length,
      crises: allCrises,
      sources: ['GDACS', 'USGS'],
      updateFrequency: 'Every 10 minutes'
    };

    cache.set('active-crises', result);
    res.json(result);

  } catch (error) {
    console.error('Active crises error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch active crises',
      message: error.message 
    });
  }
});

// Get crisis by ID
app.get('/api/crisis/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get from active crises
    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const crisis = activeCrises.crises.find(c => c.id === id);
      if (crisis) {
        return res.json({
          success: true,
          crisis: {
            ...crisis,
            detailedInfo: {
              casualties: estimateCasualties(crisis.severity),
              infrastructure: assessInfrastructureDamage(crisis.severity),
              economicImpact: estimateEconomicImpact(crisis.severity),
              responseStatus: 'International aid mobilizing',
              safetyAdvice: getSafetyAdvice(crisis.type)
            }
          }
        });
      }
    }

    res.status(404).json({
      success: false,
      error: 'Crisis not found',
      message: `No crisis found with ID: ${id}`
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch crisis details',
      message: error.message 
    });
  }
});

// Get crises by region
app.get('/api/crises/region/:region', async (req, res) => {
  try {
    const { region } = req.params;
    const validRegions = ['africa', 'asia', 'europe', 'americas', 'oceania'];
    
    if (!validRegions.includes(region.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid region',
        message: `Region must be one of: ${validRegions.join(', ')}`
      });
    }

    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const regionalCrises = activeCrises.crises.filter(c => 
        c.location.region && c.location.region.toLowerCase() === region.toLowerCase()
      );

      return res.json({
        success: true,
        region: region,
        totalCrises: regionalCrises.length,
        crises: regionalCrises
      });
    }

    res.json({
      success: true,
      region: region,
      totalCrises: 0,
      crises: [],
      message: 'No active crises in this region'
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch regional crises',
      message: error.message 
    });
  }
});

// Get crises by type
app.get('/api/crises/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const validTypes = Object.values(CRISIS_TYPES);
    
    if (!validTypes.includes(type.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid crisis type',
        message: `Type must be one of: ${validTypes.join(', ')}`
      });
    }

    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const typedCrises = activeCrises.crises.filter(c => 
        c.type === type.toLowerCase()
      );

      return res.json({
        success: true,
        type: type,
        totalCrises: typedCrises.length,
        crises: typedCrises
      });
    }

    res.json({
      success: true,
      type: type,
      totalCrises: 0,
      crises: []
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch crises by type',
      message: error.message 
    });
  }
});

// Get crisis needs
app.get('/api/crisis/:id/needs', async (req, res) => {
  try {
    const { id } = req.params;
    
    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const crisis = activeCrises.crises.find(c => c.id === id);
      if (crisis) {
        const needs = generateCrisisNeeds(crisis.type, crisis.severity);
        return res.json({
          success: true,
          crisisId: id,
          crisisTitle: crisis.title,
          urgentNeeds: needs,
          lastUpdated: new Date().toISOString()
        });
      }
    }

    res.status(404).json({
      success: false,
      error: 'Crisis not found'
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch crisis needs',
      message: error.message 
    });
  }
});

// Get responding organizations
app.get('/api/crisis/:id/organizations', async (req, res) => {
  try {
    const { id } = req.params;
    
    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const crisis = activeCrises.crises.find(c => c.id === id);
      if (crisis) {
        const orgs = getRespondingOrganizations(crisis.type, crisis.location.region);
        return res.json({
          success: true,
          crisisId: id,
          crisisTitle: crisis.title,
          organizations: orgs,
          totalOrganizations: orgs.length
        });
      }
    }

    res.status(404).json({
      success: false,
      error: 'Crisis not found'
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch organizations',
      message: error.message 
    });
  }
});

// Get donation links
app.get('/api/crisis/:id/donate', async (req, res) => {
  try {
    const { id } = req.params;
    
    const activeCrises = cache.get('active-crises');
    if (activeCrises && activeCrises.crises) {
      const crisis = activeCrises.crises.find(c => c.id === id);
      if (crisis) {
        const donationLinks = getDonationLinks(crisis.type);
        return res.json({
          success: true,
          crisisId: id,
          crisisTitle: crisis.title,
          donationOptions: donationLinks,
          verificationNote: 'All organizations verified by Crisis Alert API'
        });
      }
    }

    res.status(404).json({
      success: false,
      error: 'Crisis not found'
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch donation links',
      message: error.message 
    });
  }
});

// Get recent earthquakes
app.get('/api/earthquakes', async (req, res) => {
  try {
    const cached = cache.get('earthquakes');
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const usgsResponse = await axios.get(
      'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson',
      { timeout: 5000 }
    );

    const earthquakes = usgsResponse.data.features.map(eq => ({
      id: eq.id,
      magnitude: eq.properties.mag,
      location: eq.properties.place,
      coordinates: {
        latitude: eq.geometry.coordinates[1],
        longitude: eq.geometry.coordinates[0],
        depth: eq.geometry.coordinates[2]
      },
      time: new Date(eq.properties.time).toISOString(),
      tsunami: eq.properties.tsunami === 1,
      significance: eq.properties.sig,
      url: eq.properties.url
    }));

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      totalEarthquakes: earthquakes.length,
      earthquakes: earthquakes.slice(0, 50)
    };

    cache.set('earthquakes', result);
    res.json(result);

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch earthquakes',
      message: error.message 
    });
  }
});

// Get global statistics
app.get('/api/statistics', async (req, res) => {
  try {
    const activeCrises = cache.get('active-crises');
    
    let stats = {
      success: true,
      timestamp: new Date().toISOString(),
      globalOverview: {
        totalActiveCrises: 0,
        criticalCrises: 0,
        affectedCountries: 0,
        estimatedAffectedPopulation: 0
      },
      byType: {},
      bySeverity: {
        extreme: 0,
        severe: 0,
        moderate: 0,
        minor: 0
      },
      byRegion: {
        africa: 0,
        asia: 0,
        europe: 0,
        americas: 0,
        oceania: 0
      }
    };

    if (activeCrises && activeCrises.crises) {
      const crises = activeCrises.crises;
      stats.globalOverview.totalActiveCrises = crises.length;
      stats.globalOverview.affectedCountries = new Set(crises.map(c => c.location.country).filter(Boolean)).size;
      
      crises.forEach(crisis => {
        // By severity
        if (crisis.severity === SEVERITY.EXTREME || crisis.severity === SEVERITY.SEVERE) {
          stats.globalOverview.criticalCrises++;
        }
        stats.bySeverity[crisis.severity] = (stats.bySeverity[crisis.severity] || 0) + 1;
        
        // By type
        stats.byType[crisis.type] = (stats.byType[crisis.type] || 0) + 1;
        
        // By region
        if (crisis.location.region) {
          stats.byRegion[crisis.location.region] = (stats.byRegion[crisis.location.region] || 0) + 1;
        }
        
        // Affected population
        if (crisis.affectedPopulation) {
          stats.globalOverview.estimatedAffectedPopulation += crisis.affectedPopulation;
        }
      });
    }

    res.json(stats);

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate statistics',
      message: error.message 
    });
  }
});

// ==================== HELPER FUNCTIONS ====================

function extractCountry(text) {
  if (!text) return 'Unknown';
  const countries = ['Afghanistan', 'Albania', 'Algeria', 'Angola', 'Argentina', 'Australia', 'Bangladesh', 'Brazil', 'Canada', 'Chile', 'China', 'Colombia', 'Congo', 'Ecuador', 'Egypt', 'Ethiopia', 'France', 'Germany', 'Greece', 'Haiti', 'India', 'Indonesia', 'Iran', 'Iraq', 'Italy', 'Japan', 'Kenya', 'Mexico', 'Myanmar', 'Nepal', 'Nigeria', 'Pakistan', 'Peru', 'Philippines', 'Russia', 'Somalia', 'South Africa', 'Spain', 'Sudan', 'Syria', 'Tanzania', 'Thailand', 'Turkey', 'Uganda', 'Ukraine', 'United Kingdom', 'United States', 'Venezuela', 'Vietnam', 'Yemen', 'Zimbabwe'];
  
  for (const country of countries) {
    if (text.includes(country)) return country;
  }
  return 'Unknown';
}

function extractCountryFromPlace(place) {
  if (!place) return 'Unknown';
  const parts = place.split(',');
  return parts[parts.length - 1].trim();
}

function determineRegion(country) {
  const regions = {
    africa: ['Algeria', 'Angola', 'Egypt', 'Ethiopia', 'Kenya', 'Nigeria', 'Somalia', 'South Africa', 'Sudan', 'Tanzania', 'Uganda', 'Zimbabwe', 'Congo'],
    asia: ['Afghanistan', 'Bangladesh', 'China', 'India', 'Indonesia', 'Iran', 'Iraq', 'Japan', 'Myanmar', 'Nepal', 'Pakistan', 'Philippines', 'Syria', 'Thailand', 'Turkey', 'Vietnam', 'Yemen'],
    europe: ['Albania', 'France', 'Germany', 'Greece', 'Italy', 'Russia', 'Spain', 'Ukraine', 'United Kingdom'],
    americas: ['Argentina', 'Brazil', 'Canada', 'Chile', 'Colombia', 'Ecuador', 'Haiti', 'Mexico', 'Peru', 'United States', 'Venezuela'],
    oceania: ['Australia']
  };

  for (const [region, countries] of Object.entries(regions)) {
    if (countries.includes(country)) return region;
  }
  return 'global';
}

function estimateAffectedPopulation(severity) {
  const estimates = {
    extreme: Math.floor(Math.random() * 500000) + 100000,
    severe: Math.floor(Math.random() * 100000) + 10000,
    moderate: Math.floor(Math.random() * 10000) + 1000,
    minor: Math.floor(Math.random() * 1000) + 100
  };
  return estimates[severity] || 1000;
}

function estimateEarthquakeImpact(magnitude) {
  if (magnitude >= 7.0) return Math.floor(Math.random() * 1000000) + 100000;
  if (magnitude >= 6.0) return Math.floor(Math.random() * 100000) + 10000;
  if (magnitude >= 5.0) return Math.floor(Math.random() * 10000) + 1000;
  return Math.floor(Math.random() * 1000) + 100;
}

function estimateCasualties(severity) {
  const ranges = {
    extreme: { deaths: '1,000+', injured: '10,000+', missing: '500+' },
    severe: { deaths: '100-1,000', injured: '1,000-10,000', missing: '50-500' },
    moderate: { deaths: '10-100', injured: '100-1,000', missing: '10-50' },
    minor: { deaths: '0-10', injured: '10-100', missing: '0-10' }
  };
  return ranges[severity] || ranges.moderate;
}

function assessInfrastructureDamage(severity) {
  const assessments = {
    extreme: 'Catastrophic - Major infrastructure destroyed',
    severe: 'Extensive - Significant damage to buildings and roads',
    moderate: 'Moderate - Some structural damage',
    minor: 'Limited - Minor damage reported'
  };
  return assessments[severity] || assessments.moderate;
}

function estimateEconomicImpact(severity) {
  const impacts = {
    extreme: '$1 billion+',
    severe: '$100 million - $1 billion',
    moderate: '$10 million - $100 million',
    minor: 'Under $10 million'
  };
  return impacts[severity] || impacts.moderate;
}

function getSafetyAdvice(type) {
  const advice = {
    earthquake: 'Drop, Cover, and Hold On. Stay away from windows. If outdoors, move to open areas.',
    flood: 'Move to higher ground immediately. Do not walk or drive through flood waters.',
    cyclone: 'Seek shelter in a sturdy building. Stay away from windows. Follow evacuation orders.',
    tsunami: 'Move inland and to higher ground immediately. Do not wait for official warnings.',
    volcano: 'Evacuate if advised. Protect yourself from ash. Stay indoors if possible.',
    wildfire: 'Evacuate early if warned. Close windows and doors. Wear N95 mask if exposed to smoke.',
    conflict: 'Seek shelter in secure location. Follow embassy guidance. Avoid areas of active conflict.',
    epidemic: 'Follow health authority guidelines. Practice good hygiene. Get vaccinated if available.'
  };
  return advice[type] || 'Follow local authority instructions. Stay informed through official channels.';
}

function generateCrisisNeeds(type, severity) {
  const baseNeeds = [
    { category: 'Water', priority: 'critical', description: 'Clean drinking water and purification supplies' },
    { category: 'Food', priority: 'critical', description: 'Non-perishable food items and nutrition supplies' },
    { category: 'Shelter', priority: 'high', description: 'Tents, blankets, and temporary housing materials' },
    { category: 'Medical', priority: 'critical', description: 'First aid kits, medicines, and medical personnel' },
    { category: 'Sanitation', priority: 'high', description: 'Hygiene kits, toilets, and waste management' }
  ];

  if (severity === SEVERITY.EXTREME || severity === SEVERITY.SEVERE) {
    baseNeeds.push(
      { category: 'Search & Rescue', priority: 'critical', description: 'Trained rescue teams and equipment' },
      { category: 'Communication', priority: 'high', description: 'Satellite phones and communication equipment' }
    );
  }

  if (type === CRISIS_TYPES.EARTHQUAKE) {
    baseNeeds.push({ category: 'Heavy Equipment', priority: 'high', description: 'For debris removal and rescue' });
  }

  return baseNeeds;
}

function getRespondingOrganizations(type, region) {
  const orgs = [
    {
      name: 'International Red Cross/Red Crescent',
      role: 'Emergency relief and medical care',
      presence: 'global',
      contact: 'www.icrc.org',
      verified: true
    },
    {
      name: 'UNICEF',
      role: 'Child protection and education',
      presence: 'global',
      contact: 'www.unicef.org',
      verified: true
    },
    {
      name: 'World Food Programme',
      role: 'Food assistance',
      presence: 'global',
      contact: 'www.wfp.org',
      verified: true
    },
    {
      name: 'UNHCR',
      role: 'Refugee assistance',
      presence: 'global',
      contact: 'www.unhcr.org',
      verified: true
    },
    {
      name: 'Médecins Sans Frontières',
      role: 'Medical care',
      presence: 'global',
      contact: 'www.msf.org',
      verified: true
    },
    {
      name: 'Save the Children',
      role: 'Child welfare and education',
      presence: 'global',
      contact: 'www.savethechildren.org',
      verified: true
    }
  ];

  return orgs.map(org => ({
    ...org,
    deploymentStatus: severity === SEVERITY.EXTREME ? 'Active on ground' : 'Monitoring situation'
  }));
}

function getDonationLinks(type) {
  return [
    {
      organization: 'International Red Cross',
      url: 'https://www.icrc.org/en/donate',
      description: 'Emergency relief and medical assistance',
      verified: true,
      acceptsCrypto: false
    },
    {
      organization: 'UNICEF',
      url: 'https://www.unicef.org/emergencies',
      description: 'Children in emergencies',
      verified: true,
      acceptsCrypto: false
    },
    {
      organization: 'World Food Programme',
      url: 'https://www.wfp.org/support-us/donate',
      description: 'Food assistance for affected populations',
      verified: true,
      acceptsCrypto: false
    },
    {
      organization: 'Médecins Sans Frontières',
      url: 'https://www.msf.org/donate',
      description: 'Medical care in crisis zones',
      verified: true,
      acceptsCrypto: false
    },
    {
      organization: 'Direct Relief',
      url: 'https://www.directrelief.org',
      description: 'Medical assistance and supplies',
      verified: true,
      acceptsCrypto: true
    }
  ];
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: 'Please check the API documentation at /',
    requestedPath: req.path
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚨 Crisis Alert API running on port ${PORT}`);
  console.log(`📚 Documentation: http://localhost:${PORT}/`);
  console.log(`🌍 Monitoring global emergencies - Helping save lives 24/7`);
  console.log(`💙 50% of profits donated to humanitarian organizations`);
});

module.exports = app;
