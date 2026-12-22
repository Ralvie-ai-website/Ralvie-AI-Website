interface AssetFetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

interface Env {
  ASSETS: AssetFetcher;
  MAKE_WEBHOOK_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const SITE = 'https://www.ralvie.ai';
const BLOG_API = 'https://blog-cms.ralviewebsite.workers.dev/api/public';
const blogPosts: Record<string, { title: string; description: string; publishedAt: string }> = {
  'how-ai-receptionists-are-transforming-business-communication-in-2026': { title: 'How AI Receptionists Are Transforming Business Communication in 2026', description: 'How AI receptionists help businesses respond faster across calls, chat, messages, and customer workflows.', publishedAt: '2026-01-15' },
  'how-workforce-analytics-helps-businesses-make-better-decisions': { title: 'How Workforce Analytics Helps Businesses Make Better Decisions', description: 'Learn how workforce analytics turns everyday work context into clearer planning and operational decisions.', publishedAt: '2026-02-03' },
  'project-task-management': { title: 'Project and Task Management: A Better Way to Connect Work', description: 'See how connected projects, tasks, activity, and time context improve planning and delivery.', publishedAt: '2026-02-18' },
  'why-automated-time-tracking-is-better-than-manual-timesheets': { title: 'Why Automated Time Tracking Is Better Than Manual Timesheets', description: 'Explore how automatic time tracking captures work context without the friction of manual timesheets.', publishedAt: '2026-03-05' },
  '7-practical-ways-to-improve-employee-productivity': { title: '7 Practical Ways to Improve Employee Productivity', description: 'Practical ways to help teams protect focus, improve workload visibility, and work with better context.', publishedAt: '2026-03-20' },
  'how-customer-support-automation-improves-response-times': { title: 'How Customer Support Automation Improves Response Times', description: 'How AI support automation helps teams answer routine questions quickly and route complex requests well.', publishedAt: '2026-04-08' },
  'how-ai-appointment-booking-helps-businesses-capture-more-leads': { title: 'How AI Appointment Booking Helps Businesses Capture More Leads', description: 'Learn how AI appointment booking turns customer intent into qualified, timely meetings.', publishedAt: '2026-04-24' },
  'ai-chatbots-vs-voicebots-which-does-your-business-need': { title: 'AI Chatbots vs Voicebots: Which Does Your Business Need?', description: 'Compare AI chatbots and voicebots to choose the right customer communication experience for your business.', publishedAt: '2026-05-12' },
  'how-ai-receptionists-are-transforming-business-communication': { title: 'How AI Receptionists Are Transforming Business Communication', description: 'An overview of how AI receptionists provide responsive, connected customer communication.', publishedAt: '2026-05-27' },
};

const securityHeaders = (headers: Headers) => {
  headers.set('Content-Security-Policy', "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://embeddable-widgets.pages.dev https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://embeddable-widgets.pages.dev; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:; media-src 'self'; frame-src https://app.frontdesk.ralvie.ai https://challenges.cloudflare.com");
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('Access-Control-Allow-Origin', SITE);
  return headers;
};

const escapeHtml = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#039;');

const metaDescription = (value: string) => value.length > 160
  ? `${value.slice(0, Math.max(0, value.lastIndexOf(' ', 157))).trim()}…`
  : value;

const LEAD_FIELDS: Record<string, number> = {
  full_name: 100, work_email: 200, phone_number: 40, company_name: 150, product: 50, message: 2000,
  page_url: 500, landing_page: 500, referrer: 500,
  utm_source: 150, utm_medium: 150, utm_campaign: 150, utm_content: 150, gclid: 300, fbclid: 300,
};

const jsonReply = (status: number, body: unknown) => {
  const headers = securityHeaders(new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }));
  return new Response(JSON.stringify(body), { status, headers });
};

// POST /api/lead: verify Turnstile, clean the fields, then forward the lead to the Make webhook.
// The webhook URL lives only in the MAKE_WEBHOOK_URL secret, never in page code.
const handleLead = async (request: Request, env: Env): Promise<Response> => {
  if (request.method !== 'POST') return jsonReply(405, { error: 'Method not allowed' });
  if (!env.MAKE_WEBHOOK_URL || !env.TURNSTILE_SECRET_KEY) return jsonReply(500, { error: 'Form is not configured' });

  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return jsonReply(400, { error: 'Bad request' }); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return jsonReply(400, { error: 'Bad request' });

  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: String(input['cf-turnstile-response'] ?? '') }),
    });
    if (!((await check.json()) as { success?: boolean }).success) return jsonReply(403, { error: 'Spam check failed' });
  } catch {
    return jsonReply(502, { error: 'Spam check unavailable' });
  }

  const lead: Record<string, string> = {};
  for (const [name, max] of Object.entries(LEAD_FIELDS)) lead[name] = String(input[name] ?? '').trim().slice(0, max);
  lead.full_name = lead.full_name.replace(/\s+/g, ' ');
  if (!lead.full_name || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(lead.work_email)) {
    return jsonReply(400, { error: 'Name and a valid email are required' });
  }

  try {
    const sent = await fetch(env.MAKE_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
    return sent.ok ? jsonReply(200, { ok: true }) : jsonReply(502, { error: 'Could not send' });
  } catch {
    return jsonReply(502, { error: 'Could not send' });
  }
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const segments = url.pathname.split('/').filter(Boolean);

    if (url.hostname === 'ralvie.ai') {
      url.hostname = 'www.ralvie.ai';
      return Response.redirect(url.toString(), 308);
    }

    if (url.pathname === '/api/lead') return handleLead(request, env);

    if (url.pathname === '/frontdesk/use-cases/24-7-customer-support/' || url.pathname === '/frontdesk/use-cases/24-7-customer-support') {
      return Response.redirect(`${SITE}/frontdesk/use-cases/customer-support/`, 308);
    }

    // Preserve links to the legacy query-string blog route while keeping one
    // crawlable, canonical URL for every article.
    if (url.pathname === '/blog/post/' || url.pathname === '/blog/post') {
      const legacySlug = url.searchParams.get('slug');
      if (legacySlug && blogPosts[legacySlug]) {
        return Response.redirect(`${SITE}/blog/${encodeURIComponent(legacySlug)}/`, 301);
      }
    }

    // Serve a single static article shell for every CMS slug. The page then
    // fetches the current published article directly from the Content API.
    if (segments[0] === 'blog' && segments.length === 2 && segments[1] !== 'post') {
      const fallbackPost = blogPosts[segments[1]];
      url.pathname = '/blog/post/';
      url.searchParams.set('slug', segments[1]);
      const response = await env.ASSETS.fetch(new Request(url, request));
      if (!response.headers.get('content-type')?.includes('text/html')) {
        return new Response(response.body, { status: response.status, headers: securityHeaders(new Headers(response.headers)) });
      }

      type CmsPost = { title?: string; excerpt?: string; content_html?: string; published_at?: string; updated_at?: string; cover_image?: string; author?: { name?: string } | string };
      let cmsPost: CmsPost | null = null;
      let cmsMissing = false;
      try {
        const cmsResponse = await fetch(`${BLOG_API}/posts/${encodeURIComponent(segments[1])}`);
        if (cmsResponse.ok) cmsPost = await cmsResponse.json() as CmsPost;
        else if (cmsResponse.status === 404) cmsMissing = true;
      } catch {
        // Preserve a useful, crawlable fallback if the CMS is temporarily unavailable.
      }
      // The CMS says the article does not exist (or it never did): serve a real 404 rather than a thin,
      // indexable page. The fallback copy is only used when the CMS is temporarily unreachable.
      if (cmsMissing || (!cmsPost && !fallbackPost)) {
        const notFoundHeaders = securityHeaders(new Headers(response.headers));
        notFoundHeaders.delete('content-length');
        const shell = (await response.text()).replace(/<meta name="robots" content="[^"]*"/, '<meta name="robots" content="noindex, nofollow"');
        return new Response(shell, { status: 404, headers: notFoundHeaders });
      }
      const post = {
        title: cmsPost?.title || fallbackPost?.title || 'Blog',
        description: metaDescription(cmsPost?.excerpt || fallbackPost?.description || 'Practical AI frontdesk and productivity insights from Ralvie AI.'),
        publishedAt: cmsPost?.published_at || fallbackPost?.publishedAt || new Date().toISOString(),
        updatedAt: cmsPost?.updated_at || cmsPost?.published_at || fallbackPost?.publishedAt || new Date().toISOString(),
        content: cmsPost?.content_html || '',
        image: cmsPost?.cover_image || `${SITE}/og-image.png`,
        author: typeof cmsPost?.author === 'object' ? cmsPost.author?.name : cmsPost?.author || 'Ralvie AI',
      };

      const canonical = `${SITE}/blog/${segments[1]}/`;
      const articleSchema = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title,
        description: post.description, datePublished: post.publishedAt, dateModified: post.updatedAt,
        mainEntityOfPage: canonical, author: { '@type': 'Organization', name: post.author },
        publisher: { '@type': 'Organization', name: 'Ralvie AI', logo: { '@type': 'ImageObject', url: `${SITE}/favicon.svg` } },
        image: post.image,
      }).replace(/</g, '\\u003c');
      let html = await response.text();
      html = html
        .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(post.title)} | Ralvie AI</title>`)
        .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(post.description)}" />`)
        .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonical}" />`)
        .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
        .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeHtml(post.title)}" />`)
        .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(post.description)}" />`)
        .replace(/<meta property="og:type" content="[^"]*"\s*\/>/, '<meta property="og:type" content="article" />')
        .replace(/<meta property="og:image" content="[^"]*"\s*\/>/, `<meta property="og:image" content="${escapeHtml(post.image)}" />`)
        .replace(/<meta property="og:image:(width|height)" content="[^"]*"\s*\/>/g, "")
        .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/>/, `<meta property="og:image:alt" content="${escapeHtml(post.title)}" />`)
        .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeHtml(post.title)}" />`)
        .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(post.description)}" />`)
        .replace(/<meta name="twitter:image" content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${escapeHtml(post.image)}" />`)
        .replace(/<h1 data-post-title>[\s\S]*?<\/h1>/, `<h1 data-post-title>${escapeHtml(post.title)}</h1>`)
        .replace(/<p class="post-intro__excerpt" data-post-excerpt>[\s\S]*?<\/p>/, `<p class="post-intro__excerpt" data-post-excerpt>${escapeHtml(post.description)}</p>`);
      if (post.content) {
        html = html
          .replace(/<article class="post-content" data-post-content aria-live="polite">[\s\S]*?<\/article>/, `<article class="post-content" data-post-content aria-live="polite">${post.content}</article>`)
          .replace(/<section class="container-page post-byline" data-post-byline hidden>/, '<section class="container-page post-byline" data-post-byline>')
          .replace(/<strong data-post-author>[^<]*<\/strong>/, `<strong data-post-author>${escapeHtml(post.author)}</strong>`)
          .replace(/<span data-post-date><\/span>/, `<span data-post-date>Published: ${escapeHtml(new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))}</span>`);
      }
      html = html
        .replace('</head>', `<script type="application/ld+json">${articleSchema}</script></head>`);
      const headers = securityHeaders(new Headers(response.headers));
      headers.delete('content-length');
      return new Response(html, { status: response.status, headers });
    }

    const response = await env.ASSETS.fetch(request);
    return new Response(response.body, { status: response.status, headers: securityHeaders(new Headers(response.headers)) });
  },
};
