import { readFile, writeFile } from 'node:fs/promises';

const postsApiUrl = 'https://ndav.my.id/api/v1/posts';
const readmePath = 'README.md';
const maxPosts = 5;
const startMarker = '<!-- BLOG-POST-LIST:START -->';
const endMarker = '<!-- BLOG-POST-LIST:END -->';

const formatDate = (value) => new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(value));

const markdownEscape = (value) => value.replace(/[\[\]]/g, '\\$&');

const response = await fetch(postsApiUrl, {
  headers: { 'user-agent': 'nandasafiqalfiansyah-profile-readme-updater' },
});

if (!response.ok) {
  throw new Error(`Posts API request failed: ${response.status} ${response.statusText}`);
}

const data = await response.json();

if (!Array.isArray(data)) {
  throw new Error('Posts API returned an unexpected response shape.');
}

const posts = data
  .filter((post) => post?.published !== false)
  .filter((post) => post?.title && post?.slug && post?.publishedAt)
  .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
  .slice(0, maxPosts)
  .map((post) => ({
    title: String(post.title).trim(),
    link: `https://ndav.my.id/posts/${encodeURIComponent(post.slug)}`,
    author: String(post.author || 'Nanda Safiq Alfiansyah').trim(),
    date: String(post.publishedAt),
  }));

if (posts.length === 0) {
  throw new Error('No valid posts found in Posts API.');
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
