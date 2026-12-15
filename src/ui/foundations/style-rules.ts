// Match declarations, leaving media queries and dimensionless values alone.
export const literalLength =
  /^\s*[\w-]+:[^;{}]*?(?<![\w.])(?:[1-9]\d*(?:\.\d+)?|0?\.\d+)(?:px|em|rem|ch)\b/m;

export function misplacedSize(property: string, value: string) {
  if (
    !/^(?:margin|padding|inset|gap|row-gap|column-gap|top|right|bottom|left)(?:-|$)/.test(property)
  )
    return false;
  // Optical alignment can subtract the stroke or glyph from its hit area.
  if (value.includes('calc(') && value.includes(' - ')) return false;
  return /var\(--(?:stroke|glyph|dot)-/.test(value);
}
