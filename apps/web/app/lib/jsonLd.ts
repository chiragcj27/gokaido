/**
 * Serialises structured data for a `<script type="application/ld+json">`.
 * JSON.stringify alone isn't safe inside a script tag: a product name or blog
 * title containing `</script>` would close it and run whatever follows. Escape
 * the characters that can end the tag or break the parse; JSON parsers read
 * the \u escapes back as the original characters.
 */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
