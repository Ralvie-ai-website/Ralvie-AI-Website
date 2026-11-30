interface AssetFetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

interface Env {
  ASSETS: AssetFetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const segments = url.pathname.split('/').filter(Boolean);

    // Serve a single static article shell for every CMS slug. The page then
    // fetches the current published article directly from the Content API.
    if (segments[0] === 'blog' && segments.length === 2 && segments[1] !== 'post') {
      url.pathname = '/blog/post/';
      url.searchParams.set('slug', segments[1]);
      return env.ASSETS.fetch(new Request(url, request));
    }

    return env.ASSETS.fetch(request);
  },
};
