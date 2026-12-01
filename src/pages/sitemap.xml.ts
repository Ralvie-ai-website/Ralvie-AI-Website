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
  '/blog/how-ai-receptionists-are-transforming-business-communication-in-2026/',
  '/blog/how-workforce-analytics-helps-businesses-make-better-decisions/',
  '/blog/project-task-management/',
  '/blog/why-automated-time-tracking-is-better-than-manual-timesheets/',
  '/blog/7-practical-ways-to-improve-employee-productivity/',
  '/blog/how-customer-support-automation-improves-response-times/',
  '/blog/how-ai-appointment-booking-helps-businesses-capture-more-leads/',
  '/blog/ai-chatbots-vs-voicebots-which-does-your-business-need/',
  '/blog/how-ai-receptionists-are-transforming-business-communication/',
];

export const GET: APIRoute = () => {
  const urls = pages
    .map((path) => `  <url><loc>https://www.ralvie.ai${path}</loc><lastmod>2026-12-01</lastmod></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
