// Entry point on Cloudflare Workers. The site's own files are served before this runs.
export { Records } from './server/records.js'
export default {
  fetch: (request, env) => new URL(request.url).pathname.startsWith('/api/')
    ? env.RECORDS.getByName('class').fetch(request)
    : new Response('404', { status: 404 })
}
