'use strict';

// ============================================================================
//  University Project Dashboard  —  Cloud Computing (BS CS)
//  Shows: live Pakistani timestamp, pod/container hostname, visitor counter.
//  Also exposes GET /health for Kubernetes liveness/readiness probes.
// ============================================================================

const express = require('express');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

// ----------------------------------------------------------------------------
//  EDIT ME  —  fill in your own details. Nothing else below needs changing.
// ----------------------------------------------------------------------------
const STUDENT = {
  name:        'Muhammad Anas',
  sapId:      '55412',                 // <-- put your roll number
  university:  'Riphah International University',    // <-- put your university
  department:  'Department of Computer Science',
  course:      'Cloud Computing \u2026 BS CS',
  instructor:  'Sir Sharjeel Gilani',         // <-- put your instructor's name
  projectTitle:'Deploying a Node.js App with Docker, Amazon ECR & Kubernetes'
};

// Accent colour for the dashboard. Try '#1e3a8a' (navy), '#047857' (green),
// '#7c2d12' (maroon), '#6d28d9' (purple) to match your university.
const ACCENT = '#1e3a8a';

// In-memory visitor counter. Lives only in THIS pod's memory — each replica
// keeps its own count. That is intentional: it makes the scaling demo show
// two pods with two independent counters and two different hostnames.
let visitorCount = 0;

// Pakistani date/time, 12-hour clock.
function pakTime(opts) {
  return new Date().toLocaleString('en-PK', Object.assign({ timeZone: 'Asia/Karachi', hour12: true }, opts));
}

// ----------------------------------------------------------------------------
//  Health endpoint — does NOT touch visitorCount, so Kubernetes probes hitting
//  it every few seconds don't inflate your numbers.
// ----------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    hostname: os.hostname(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: pakTime()
  });
});

// ----------------------------------------------------------------------------
//  Main dashboard page
// ----------------------------------------------------------------------------
app.get('/', (req, res) => {
  visitorCount += 1;

  const hostname = os.hostname();                         // = pod/container ID in Kubernetes
  const timestamp = pakTime({ dateStyle: 'full', timeStyle: 'short' });

  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${STUDENT.projectTitle} — ${STUDENT.name}</title>
  <style>
    :root{ --accent:${ACCENT}; }
    *{ box-sizing:border-box; margin:0; padding:0; }
    body{
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
      background:#eef2f7; color:#1f2937; min-height:100vh; padding:24px;
      display:flex; align-items:center; justify-content:center;
    }
    .dash{ width:100%; max-width:760px; background:#fff; border-radius:16px;
           overflow:hidden; box-shadow:0 24px 60px rgba(15,23,42,.18); }

    /* header */
    .top{ background:linear-gradient(135deg,var(--accent),#0f172a); color:#fff;
          padding:22px 28px; display:flex; justify-content:space-between; align-items:flex-start; gap:16px; }
    .top .uni{ font-size:1.15rem; font-weight:800; letter-spacing:.3px; }
    .top .dept{ font-size:.8rem; color:#cbd5e1; margin-top:2px; }
    .live{ flex:0 0 auto; display:flex; align-items:center; gap:7px; background:rgba(255,255,255,.14);
           border:1px solid rgba(255,255,255,.25); padding:5px 12px; border-radius:999px; font-size:.72rem; font-weight:700; }
    .blink{ width:9px; height:9px; border-radius:50%; background:#34d399; box-shadow:0 0 0 0 rgba(52,211,153,.7);
            animation:pulse 1.6s infinite; }
    @keyframes pulse{ 0%{box-shadow:0 0 0 0 rgba(52,211,153,.7);} 70%{box-shadow:0 0 0 8px rgba(52,211,153,0);} 100%{box-shadow:0 0 0 0 rgba(52,211,153,0);} }

    /* project title */
    .title{ padding:20px 28px 6px; }
    .title .k{ text-transform:uppercase; letter-spacing:2px; font-size:.66rem; color:var(--accent); font-weight:800; }
    .title h1{ font-size:1.32rem; line-height:1.3; margin-top:4px; color:#0f172a; }

    /* student info grid */
    .info{ display:grid; grid-template-columns:1fr 1fr; gap:1px; background:#e5e7eb;
           margin:16px 28px; border:1px solid #e5e7eb; border-radius:10px; overflow:hidden; }
    .info .cell{ background:#fff; padding:11px 14px; }
    .info .lbl{ font-size:.66rem; text-transform:uppercase; letter-spacing:1px; color:#94a3b8; font-weight:700; }
    .info .val{ font-size:.92rem; font-weight:700; color:#1f2937; margin-top:2px; }

    /* live status panel */
    .status{ margin:8px 28px 4px; }
    .status .h{ font-size:.7rem; text-transform:uppercase; letter-spacing:1.5px; color:#64748b; font-weight:800; margin-bottom:8px; }
    .stat{ display:flex; justify-content:space-between; align-items:center; gap:14px;
           padding:13px 16px; border:1px solid #e5e7eb; border-radius:11px; margin-bottom:9px; background:#f8fafc; }
    .stat .l{ color:#64748b; font-size:.82rem; }
    .stat .v{ font-weight:800; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; text-align:right; word-break:break-all; color:#0f172a; }
    .pill{ display:inline-block; background:var(--accent); color:#fff; padding:3px 14px; border-radius:999px; font-size:1.05rem; font-weight:800; }

    /* footer */
    .foot{ padding:14px 28px 22px; border-top:1px solid #eef2f7; }
    .pills{ display:flex; flex-wrap:wrap; gap:7px; margin-bottom:10px; }
    .tp{ background:#eef2ff; color:var(--accent); font-weight:700; font-size:.7rem; padding:4px 11px; border-radius:7px; }
    .note{ font-size:.74rem; color:#94a3b8; line-height:1.5; }
    .note a{ color:var(--accent); font-weight:700; text-decoration:none; }
  </style>
</head>
<body>
  <main class="dash">
    <div class="top">
      <div>
        <div class="uni">${STUDENT.university}</div>
        <div class="dept">${STUDENT.department}</div>
      </div>
      <div class="live"><span class="blink"></span> LIVE</div>
    </div>

    <div class="title">
      <div class="k">${STUDENT.course}</div>
      <h1>${STUDENT.projectTitle}</h1>
    </div>

    <div class="info">
      <div class="cell"><div class="lbl">Student</div><div class="val">${STUDENT.name}</div></div>
      <div class="cell"><div class="lbl">Sap Id</div><div class="val">${STUDENT.sapId}</div></div>
      <div class="cell"><div class="lbl">Course</div><div class="val">${STUDENT.course}</div></div>
      <div class="cell"><div class="lbl">Instructor</div><div class="val">${STUDENT.instructor}</div></div>
    </div>

    <div class="status">
      <div class="h">Live System Status</div>
      <div class="stat"><span class="l">Server time (Pakistan)</span><span class="v">${timestamp}</span></div>
      <div class="stat"><span class="l">Server node — Pod / Container ID</span><span class="v">${hostname}</span></div>
      <div class="stat"><span class="l">Page views (this pod)</span><span class="v"><span class="pill">${visitorCount}</span></span></div>
    </div>

    <div class="foot">
      <div class="pills">
        <span class="tp">Node.js</span><span class="tp">Docker</span><span class="tp">Amazon ECR</span>
        <span class="tp">Kubernetes</span><span class="tp">Minikube on EC2</span><span class="tp">AWS Free Tier</span>
      </div>
      <p class="note">
        Refresh to see the time update and the view counter rise. After scaling to 2 replicas,
        the <b>Server node</b> alternates between two pods, each with its own counter.
        Health check: <a href="/health">/health</a>.
      </p>
    </div>
  </main>
</body>
</html>`);
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT} (pod/host: ${os.hostname()})`);
});