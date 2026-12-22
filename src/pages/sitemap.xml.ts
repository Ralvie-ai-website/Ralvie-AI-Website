import type { APIRoute } from 'astro';

const pages = [
  '/',
  '/ai-crm/',
  '/ai-email-manager/',
  '/ai-phone-receptionist/',
  '/ai-web-voicebot/',
  '/ai-website-chatbot/',
  '/ai-website-forms/',
  '/book-demo/',
  '/contact/',
  '/frontdesk/',
  '/hire/',
  '/hire/jobs/',
  '/hire/ai-interview/',
  '/hire/pipeline/',
  '/hire/candidates/',
  '/hire/offers/',
  '/hire/calendar/',
  '/hire/engage/',
  '/hire/dashboard/',
  '/frontdesk-privacy-policy/',
  '/frontdesk-terms-and-conditions/',
  '/frontdesk/industries/education-institutions/',
  '/frontdesk/industries/financial-services/',
  '/frontdesk/industries/healthcare-clinics/',
  '/frontdesk/industries/hotels-hospitality/',
  '/frontdesk/industries/real-estate/',
  '/frontdesk/use-cases/crm-lead-management/',
  '/frontdesk/use-cases/customer-support/',
  '/frontdesk/use-cases/human-like-ai-call-chat-handling/',
  '/frontdesk/use-cases/multilingual-support/',
  '/frontdesk/use-cases/smart-call-routing/',
  '/pricing/',
  '/privacy-policy/',
  '/productivity/',
  '/productivity/automatic-activity-tracking/',
  '/productivity/dashboard/',
  '/productivity/projects/',
  '/productivity/screen-captures/',
  '/productivity/tasks/',
  '/productivity/time-logs/',
  '/productivity/industries/agency/',
  '/productivity/industries/consultancy/',
  '/productivity/industries/enterprise/',
  '/productivity/industries/professional-services/',
  '/productivity/industries/saas/',
  '/productivity/use-cases/dashboards-reports/',
  '/productivity/use-cases/employee-productivity/',
  '/productivity/use-cases/project-management/',
  '/productivity/use-cases/task-management/',
  '/productivity/use-cases/time-tracking/',
  '/terms-and-conditions/',
  '/blog/',
  '/platform/smart-tickets/',
  '/platform/ai-calendar/',
  '/platform/dashboards-reporting/',
];

const BLOG_API = 'https://blog-cms.ralviewebsite.workers.dev/api/public';

type CmsPostSummary = { slug?: string; published_at?: string; updated_at?: string };

const fetchPublishedPosts = async (): Promise<CmsPostSummary[]> => {
  try {
    const response = await fetch(`${BLOG_API}/posts?limit=100`);
    if (!response.ok) return [];
    const data = (await response.json()) as { posts?: CmsPostSummary[] };
    return Array.isArray(data.posts) ? data.posts : [];
  } catch {
    return [];
  }
};

const entry = (path: string, lastmod?: string) =>
  `  <url><loc>https://www.ralvie.ai${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;

export const GET: APIRoute = async () => {
  const posts = await fetchPublishedPosts();
  const urls = [
    ...pages.map((path) => entry(path)),
    ...posts
      .filter((post) => post.slug)
      .map((post) => entry(`/blog/${post.slug}/`, (post.updated_at || post.published_at || '').slice(0, 10) || undefined)),
  ].join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
