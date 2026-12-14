export function milliseconds(value: string) {
  const time = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/.exec(value.trim());
  if (!time)
    throw new Error('Expected a CSS duration in ms or s, received ' + JSON.stringify(value));
  return Number(time[1]) * (time[2] === 'ms' ? 1 : 1000);
}

export function pixels(value: string) {
  const length = value.trim();
  if (length === '0') return 0;
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)px$/.test(length))
    throw new Error('Expected a CSS length in px, received ' + JSON.stringify(value));
  return Number(length.slice(0, -2));
}

export function literalToken(source: string, name: `--${string}`) {
  const value = source.match(new RegExp('^\\s*' + name + ':\\s*([^;{}]+);', 'm'))?.[1].trim();
  if (!value || value.includes('var(')) throw new Error('Expected a literal value for ' + name);
  return value;
}
