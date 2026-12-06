// Target known unwanted crawler signatures that have bypassed the extension.
// No network lookups, broad browser heuristics, cookies, or routing changes.
const denied = /\b(?:PerplexityBot|Perplexity-User|Baiduspider(?:-render)?|Bytespider|PetalBot|YouBot|DotBot|ClaudeBot|Claude-SearchBot|Claude-User|SemrushBot|SERankingBacklinksBot|AhrefsBot|Sogou web spider|MJ12bot|GPTBot|CCBot|Amazonbot|Meta-ExternalAgent|OAI-SearchBot)\b/i;
const diagnosticPaths = new Set(['/internet-providers/il/winnetka','/internet-providers/pa/hudson','/internet-providers/zip/07509','/internet-providers/ks/potwin','/internet-providers/massachusetts/swansea','/internet-providers/tn/east-germantown','/internet-providers/wv/prosperity','/internet-providers/nc/whispering-pines']);
export default async function (request, context) {
  if (denied.test(request.headers.get('user-agent') || '')) {
    return new Response('Forbidden', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store' } });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const url = new URL(request.url);
  if (url.hostname !== 'internet-4-all.com' || !url.pathname.startsWith('/internet-providers/')) return;
  if (!diagnosticPaths.has(url.pathname.replace(/\/$/, '')) && Math.random() >= 0.02) return;
  const response = await context.next({ sendConditionalRequest: true });
  try {
    if (response.status >= 300 && response.status < 400 && response.headers.has('location')) {
      const target = new URL(response.headers.get('location'), url);
      console.log('I4A_REDIRECT_AUDIT ' + JSON.stringify({status: response.status, sameUrl: target.href === url.href, sameOrigin: target.origin === url.origin, samePath: target.pathname === url.pathname, sameQuery: target.search === url.search, path: url.pathname, targetPath: target.pathname}));
    }
  } catch (_) { /* Diagnostics must not affect the downstream response. */ }
  return response;
}
export const config = { path: '/*', onError: 'bypass' };
