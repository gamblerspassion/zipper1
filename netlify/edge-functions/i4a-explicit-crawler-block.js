// Target known unwanted crawler signatures that have bypassed the extension.
// No network lookups, broad browser heuristics, cookies, or routing changes.
const denied = /\b(?:PerplexityBot|Perplexity-User|Baiduspider(?:-render)?|Bytespider|PetalBot|YouBot|DotBot|ClaudeBot|Claude-SearchBot|Claude-User|SemrushBot|SERankingBacklinksBot|AhrefsBot|Sogou web spider|MJ12bot|GPTBot|CCBot|Amazonbot|Meta-ExternalAgent|OAI-SearchBot)\b/i;
export default function (request) {
  if (!denied.test(request.headers.get("user-agent") || "")) return;
  return new Response("Forbidden", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
}
export const config = { path: "/*", onError: "bypass" };
