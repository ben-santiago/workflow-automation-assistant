// Short links for the portfolio QR text, through the Short.io API.
//   node job-search/shortlink.js <long-url> <path> [title]   -> prints the short URL
// Creates ben-santiago.s.gy/<path> pointing at <long-url>, or reuses it if it
// already exists (and repoints it if the long URL changed).
// The API key is a network secret on the cloud environment: the proxy adds the
// Authorization header to requests for api.short.io. It is never in this repo.
const { execFileSync } = require('child_process');

const DOMAIN = 'ben-santiago.s.gy';

function api(method, url, body) {
  const args = ['-s', '-m', '20', '-X', method, url, '-H', 'accept: application/json', '-w', '\n%{http_code}'];
  if (body) args.push('-H', 'content-type: application/json', '--data-binary', JSON.stringify(body));
  const raw = execFileSync('curl', args, { encoding: 'utf8' });
  const i = raw.lastIndexOf('\n');
  const status = +raw.slice(i + 1);
  let data = {}; try { data = JSON.parse(raw.slice(0, i)); } catch {}
  return { status, data };
}

function ensure(longUrl, path, title) {
  const made = api('POST', 'https://api.short.io/links', { domain: DOMAIN, originalURL: longUrl, path, title });
  if (made.status === 200 || made.status === 201) return made.data.secureShortURL || made.data.shortURL;
  if (made.status === 401 || made.status === 403) throw new Error('Short.io refused the key (check the network secret for api.short.io)');
  // Already exists: look it up, repoint if needed.
  const found = api('GET', `https://api.short.io/links/expand?domain=${encodeURIComponent(DOMAIN)}&path=${encodeURIComponent(path)}`);
  if (found.status !== 200) throw new Error(`Short.io ${made.status}: ${JSON.stringify(made.data)}`);
  if (found.data.originalURL !== longUrl) {
    const upd = api('POST', `https://api.short.io/links/${found.data.idString}`, { originalURL: longUrl });
    if (upd.status !== 200) throw new Error(`Short.io update ${upd.status}: ${JSON.stringify(upd.data)}`);
  }
  return found.data.secureShortURL || found.data.shortURL;
}

module.exports = { ensure, DOMAIN };

if (require.main === module) {
  const [longUrl, path, title] = process.argv.slice(2);
  if (!longUrl || !path) { console.error('usage: node job-search/shortlink.js <long-url> <path> [title]'); process.exit(1); }
  console.log(ensure(longUrl, path, title || path));
}
