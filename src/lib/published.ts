import { readdirSync, readFileSync } from 'node:fs';

export const notebookDir = './src/content/notebook';

/**
 * Notebook files whose frontmatter says `draft: false`. Anything else counts
 * as a draft, including a file with no `draft` line or a misspelt one.
 */
export function publishedFiles(): string[] {
  return readdirSync(notebookDir, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.md'))
    .filter((file) => {
      const text = readFileSync(`${notebookDir}/${file}`, 'utf8');
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
      return /^draft:\s*false\s*$/m.test(frontmatter);
    });
}
