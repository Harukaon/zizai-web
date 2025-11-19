import TurndownService from 'turndown'
import MarkdownIt from 'markdown-it'

const turndownService = new TurndownService({
  headingStyle: 'atx', // Use '#' for headings
  codeBlockStyle: 'fenced', // Use ``` for code blocks
})

const mdParser = new MarkdownIt({
  html: true,
  linkify: true,
  typography: true,
});

/**
 * Converts an HTML string to a Markdown string.
 * @param {string} htmlString The HTML string to convert.
 * @returns {string} The converted Markdown string.
 */
export function htmlToMarkdown(htmlString) {
  if (!htmlString) {
    return ''
  }
  return turndownService.turndown(htmlString)
}

/**
 * Converts Markdown string to HTML string.
 * @param {string} md Markdown text
 * @returns {string} html string
 */
export function markdownToHtml(md) {
  if (!md) return '';
  return mdParser.render(md);
} 