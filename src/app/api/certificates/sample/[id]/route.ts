import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
    <rect width="800" height="560" fill="#071026"/>
    <rect x="24" y="24" width="752" height="512" rx="16" fill="#0B1633" stroke="#F59E0B" stroke-width="3"/>
    <rect x="40" y="40" width="720" height="480" rx="12" fill="none" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="1.5"/>
    <text x="400" y="110" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="22" letter-spacing="4" fill="#FBBF24">NIAT X CDU SPORTS COMMITTEE</text>
    <text x="400" y="175" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="40" fill="#F8FAFC">CERTIFICATE OF MERIT</text>
    <text x="400" y="250" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#94A3B8">Verified Athletic Participation &amp; Achievement Record</text>
    <text x="400" y="315" text-anchor="middle" font-family="monospace" font-weight="700" font-size="28" fill="#38BDF8">CREDENTIAL ID: TBL26-CERT-${safeId}</text>
    <text x="400" y="420" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="#10B981">THE BIG LEAGUE 2026 • OFFICIAL VERIFICATION DOCUMENT</text>
  </svg>`;
  return new NextResponse(svg, {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
