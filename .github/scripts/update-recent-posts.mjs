import { readFile, writeFile } from 'node:fs/promises';

const feedUrl = 'https://ndav.my.id/rss.xml';
const readmePath = 'README.md';
const maxPosts = 5;
const startMarker = '<!-- BLOG-POST-LIST:START -->';
const endMarker = '<!-- BLOG-POST-LIST:END -->';

const decodeXml = (value = '') => value
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

const getTag = (xml, tag) => {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return decodeXml(match?.[1]);
};

const formatDate = (value) => new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(value));

const markdownEscape = (value) => value.replace(/[\[\]]/g, '\\$&');

const response = await fetch(feedUrl, {
  headers: { 'user-agent': 'nandasafiqalfiansyah-profile-readme-updater' },
});

if (!response.ok) {
  throw new Error(`RSS request failed: ${response.status} ${response.statusText}`);
}

const rss = await response.text();
const posts = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
  .slice(0, maxPosts)
  .map(([, item]) => ({
    title: getTag(item, 'title'),
    link: getTag(item, 'link'),
    author: getTag(item, 'dc:creator') || 'Nanda Safiq Alfiansyah',
    date: getTag(item, 'pubDate'),
  }))
  .filter(({ title, link, date }) => title && /^https:\/\/ndav\.my\.id\//.test(link) && date);

if (posts.length === 0) {
  throw new Error('No valid posts found in RSS feed.');
}

const list = posts
  .map(({ title, link, author, date }) => `- [${markdownEscape(title)}](${link}) · *${markdownEscape(author)} · ${formatDate(date)}*`)
  .join('\n');

const readme = await readFile(readmePath, 'utf8');
const markerPattern = new RegExp(`(${startMarker})[\\s\\S]*?(${endMarker})`);

if (!markerPattern.test(readme)) {
  throw new Error('README article-list markers are missing.');
}

await writeFile(readmePath, readme.replace(markerPattern, `$1\n${list}\n$2`));
