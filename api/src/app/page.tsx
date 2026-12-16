export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui", padding: 32 }}>
      <h1>VergeCare Inspection API</h1>
      <p>AI-powered construction snagging and property maintenance intelligence.</p>
      <ul>
        <li>GET /api/health</li>
        <li>POST /api/submissions</li>
        <li>GET /api/submissions/[id]</li>
        <li>GET /api/submissions/[id]/status</li>
        <li>GET /api/submissions/[id]/defects</li>
        <li>GET /api/submissions/[id]/snag-list</li>
        <li>POST /api/uploads/token</li>
        <li>GET /api/media/[id]</li>
      </ul>
    </main>
  );
}
