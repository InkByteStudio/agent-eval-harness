// Translate PCRE-style inline flags (e.g. "(?i)foo") into the JavaScript
// RegExp form ("foo" with flags "i"). YAML tasks and corpus payloads in the
// tutorial use the (?i) shorthand, which is more familiar to most readers
// than the JS-native `/foo/i` literal form. JavaScript's RegExp engine does
// not support inline flags, so we translate here at compile time.
const INLINE_FLAG_RE = /^\(\?([a-z]+)\)/;

export function compilePattern(pattern: string): RegExp {
  const match = pattern.match(INLINE_FLAG_RE);
  if (match) {
    return new RegExp(pattern.slice(match[0]!.length), match[1]!);
  }
  return new RegExp(pattern);
}
