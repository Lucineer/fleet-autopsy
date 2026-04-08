interface Incident {
  id: string;
  vesselId: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'investigating' | 'root-cause-analysis' | 'action-items' | 'resolved' | 'closed';
  title: string;
  description: string;
  timeline: TimelineEvent[];
  rootCauses: string[];
  actionItems: ActionItem[];
  similarIncidentIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface TimelineEvent {
  id: string;
  timestamp: string;
  description: string;
  evidence?: string;
}

interface ActionItem {
  id: string;
  description: string;
  owner: string;
  dueDate: string;
  status: 'pending' | 'in-progress' | 'completed' | 'verified';
  preventionScore: number;
}

interface Pattern {
  id: string;
  name: string;
  description: string;
  commonRootCauses: string[];
  incidentCount: number;
  lastSeen: string;
}

interface AutopsyRequest {
  vesselId: string;
  title: string;
  description: string;
  severity: Incident['severity'];
  initialTimeline: Omit<TimelineEvent, 'id'>[];
}

const DB = {
  incidents: [] as Incident[],
  patterns: [] as Pattern[],
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function detectSimilarIncidents(incident: Incident): string[] {
  const keywords = [
    ...incident.title.toLowerCase().split(' '),
    ...incident.description.toLowerCase().split(' '),
  ].filter(word => word.length > 4);

  return DB.incidents
    .filter(existing => {
      if (existing.id === incident.id) return false;
      
      const existingText = (existing.title + ' ' + existing.description).toLowerCase();
      const keywordMatches = keywords.filter(keyword => 
        existingText.includes(keyword)
      ).length;
      
      return keywordMatches > 2 || 
             existing.rootCauses.some(rc => 
               incident.rootCauses.some(newRc => 
                 newRc.toLowerCase().includes(rc.toLowerCase()) || 
                 rc.toLowerCase().includes(newRc.toLowerCase())
               )
             );
    })
    .map(i => i.id);
}

function updatePatterns(incident: Incident): void {
  incident.rootCauses.forEach(rootCause => {
    const existingPattern = DB.patterns.find(p => 
      p.commonRootCauses.some(crc => 
        crc.toLowerCase().includes(rootCause.toLowerCase()) || 
        rootCause.toLowerCase().includes(crc.toLowerCase())
      )
    );

    if (existingPattern) {
      existingPattern.incidentCount++;
      existingPattern.lastSeen = new Date().toISOString();
    } else {
      DB.patterns.push({
        id: generateId(),
        name: `Pattern-${DB.patterns.length + 1}`,
        description: `Pattern involving ${rootCause}`,
        commonRootCauses: [rootCause],
        incidentCount: 1,
        lastSeen: new Date().toISOString(),
      });
    }
  });
}

function htmlResponse(content: string, status = 200): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fleet Autopsy - Vessel Incident Analysis</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Inter', sans-serif;
      background-color: #0a0a0f;
      color: #e2e8f0;
      line-height: 1.6;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 20px;
      flex: 1;
    }
    
    header {
      background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);
      border-bottom: 1px solid #1e293b;
      padding: 2rem 0;
      margin-bottom: 3rem;
    }
    
    .hero {
      text-align: center;
    }
    
    .hero h1 {
      font-size: 3rem;
      font-weight: 700;
      background: linear-gradient(90deg, #64748b, #94a3b8);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 1rem;
    }
    
    .hero p {
      font-size: 1.2rem;
      color: #94a3b8;
      max-width: 600px;
      margin: 0 auto;
    }
    
    .features {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 2rem;
      margin: 3rem 0;
    }
    
    .feature-card {
      background: #1a1a2e;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 2rem;
      transition: transform 0.3s ease, border-color 0.3s ease;
    }
    
    .feature-card:hover {
      transform: translateY(-4px);
      border-color: #64748b;
    }
    
    .feature-card h3 {
      color: #64748b;
      margin-bottom: 1rem;
      font-size: 1.3rem;
    }
    
    .endpoints {
      background: #1a1a2e;
      border-radius: 8px;
      padding: 2rem;
      margin: 3rem 0;
      border: 1px solid #334155;
    }
    
    .endpoint {
      margin: 1.5rem 0;
      padding: 1.5rem;
      background: #0a0a0f;
      border-radius: 6px;
      border-left: 4px solid #64748b;
    }
    
    .method {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      background: #64748b;
      color: #0a0a0f;
      border-radius: 4px;
      font-weight: 600;
      margin-right: 1rem;
    }
    
    .path {
      font-family: monospace;
      color: #94a3b8;
    }
    
    footer {
      margin-top: auto;
      background: #1a1a2e;
      border-top: 1px solid #334155;
      padding: 2rem 0;
      text-align: center;
      color: #64748b;
    }
    
    .footer-content {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 20px;
    }
    
    .health-status {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      background: #065f46;
      color: #d1fae5;
      border-radius: 20px;
      font-size: 0.9rem;
    }
    
    .status-dot {
      width: 8px;
      height: 8px;
      background: #10b981;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    
    @media (max-width: 768px) {
      .hero h1 {
        font-size: 2rem;
      }
      
      .features {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <header>
    <div class="container">
      <div class="hero">
        <h1>Fleet Autopsy</h1>
        <p>Post-mortem analysis of vessel failures and incidents. Investigate, learn, and prevent future incidents with blameless analysis.</p>
      </div>
    </div>
  </header>
  
  <main class="container">
    <section class="features">
      <div class="feature-card">
        <h3>Incident Timeline</h3>
        <p>Reconstruct the sequence of events with detailed timestamps and evidence collection.</p>
      </div>
      
      <div class="feature-card">
        <h3>Root Cause Analysis</h3>
        <p>Identify underlying causes through systematic investigation techniques.</p>
      </div>
      
      <div class="feature-card">
        <h3>Blameless Post-Mortem</h3>
        <p>Focus on systemic improvements rather than individual blame.</p>
      </div>
      
      <div class="feature-card">
        <h3>Action Items Tracking</h3>
        <p>Assign and monitor preventive actions with ownership and deadlines.</p>
      </div>
      
      <div class="feature-card">
        <h3>Similar Incident Detection</h3>
        <p>Automatically identify patterns across historical incidents.</p>
      </div>
      
      <div class="feature-card">
        <h3>Prevention Tracking</h3>
        <p>Measure effectiveness of implemented preventive measures.</p>
      </div>
    </section>
    
    <section class="endpoints">
      <h2 style="color: #64748b; margin-bottom: 2rem;">API Endpoints</h2>
      
      <div class="endpoint">
        <span class="method">POST</span>
        <span class="path">/api/autopsy</span>
        <p style="margin-top: 0.5rem; color: #cbd5e1;">Create a new incident autopsy with initial timeline and details.</p>
      </div>
      
      <div class="endpoint">
        <span class="method">GET</span>
        <span class="path">/api/incidents</span>
        <p style="margin-top: 0.5rem; color: #cbd5e1;">Retrieve all incidents with filtering and pagination support.</p>
      </div>
      
      <div class="endpoint">
        <span class="method">GET</span>
        <span class="path">/api/patterns</span>
        <p style="margin-top: 0.5rem; color: #cbd5e1;">Get detected patterns across historical incidents.</p>
      </div>
      
      <div class="endpoint">
        <span class="method">GET</span>
        <span class="path">/health</span>
        <p style="margin-top: 0.5rem; color: #cbd5e1;">Health check endpoint.</p>
      </div>
    </section>
    
    <div style="text-align: center; margin: 3rem 0;">
      <div class="health-status">
        <div class="status-dot"></div>
        <span>All Systems Operational</span>
      </div>
    </div>
  </main>
  
  <footer>
    <div class="footer-content">
      <p>Fleet Autopsy &copy; ${new Date().getFullYear()} - Vessel Incident Analysis System</p>
      <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #475569;">Dark #0a0a0f | Accent #64748b | Inter</p>
    </div>
  </footer>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com;"
    }
  });
}

async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  // Health check
  if (path === '/health') {
    return new Response(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }), {
      headers: {
        'Content-Type': 'application/json',
        'X-Frame-Options': 'DENY'
      }
    });
  }

  // API endpoints
  if (path === '/api/autopsy' && request.method === 'POST') {
    try {
      const data = await request.json() as AutopsyRequest;
      
      const incident: Incident = {
        id: generateId(),
        vesselId: data.vesselId,
        timestamp: new Date().toISOString(),
        severity: data.severity,
        status: 'investigating',
        title: data.title,
        description: data.description,
        timeline: data.initialTimeline.map(event => ({
          ...event,
          id: generateId()
        })),
        rootCauses: [],
        actionItems: [],
        similarIncidentIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      incident.similarIncidentIds = detectSimilarIncidents(incident);
      DB.incidents.push(incident);
      updatePatterns(incident);

      return new Response(JSON.stringify({ 
        success: true, 
        incidentId: incident.id,
        similarIncidents: incident.similarIncidentIds.length
      }), {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
          'X-Frame-Options': 'DENY'
        }
      });
    } catch (error) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Invalid request body' 
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'X-Frame-Options': 'DENY'
        }
      });
    }
  }

  if (path === '/api/incidents' && request.method === 'GET') {
    const status = url.searchParams.get('status');
    const severity = url.searchParams.get('severity');
    
    let filtered = DB.incidents;
    
    if (status) {
      filtered = filtered.filter(incident => incident.status === status);
    }
    
    if (severity) {
      filtered = filtered.filter(incident => incident.severity === severity);
    }
    
    return new Response(JSON.stringify({
      incidents: filtered,
      total: filtered.length,
      filters: { status, severity }
    }), {
      headers: {
        'Content-Type': 'application/json',
        'X-Frame-Options': 'DENY'
      }
    });
  }

  if (path === '/api/patterns' && request.method === 'GET') {
    const minIncidents = parseInt(url.searchParams.get('minIncidents') || '1');
    
    const filtered = DB.patterns.filter(pattern => 
      pattern.incidentCount >= minIncidents
    );
    
    return new Response(JSON.stringify({
      patterns: filtered,
      total: filtered.length
    }), {
      headers: {
        'Content-Type': 'application/json',
        'X-Frame-Options': 'DENY'
      }
    });
  }

  // Serve HTML for root path
  if (path === '/') {
    return htmlResponse('');
  }

  // 404 for unknown routes
  return new Response(JSON.stringify({ 
    error: 'Not found',
    availableEndpoints: [
      'GET /',
      'POST /api/autopsy',
      'GET /api/incidents',
      'GET /api/patterns',
      'GET /health'
    ]
  }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json',
      'X-Frame-Options': 'DENY'
    }
  });
}

const worker: ExportedHandler = {
  fetch: handleRequest
};
const sh = {"Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-ancestors 'none'","X-Frame-Options":"DENY"};
export default { async fetch(r: Request) { const u = new URL(r.url); if (u.pathname==='/health') return new Response(JSON.stringify({status:'ok'}),{headers:{'Content-Type':'application/json',...sh}}); return new Response(html,{headers:{'Content-Type':'text/html;charset=UTF-8',...sh}}); }};