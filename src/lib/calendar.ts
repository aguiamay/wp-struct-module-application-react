import { safeHttps, type Entities } from './presentation';

function text(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|[\r\n]/g, '\\n').replace(/[,;]/g, m => '\\' + m);
}

function instant(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = '';
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    bytes += size;
    result += char;
  }
  return result;
}

export function calendar(live: Entities['Live']) {
  if (!live.startsAt || !live.endsAt || !live.publishedAt) return;
  if (![live.startsAt, live.endsAt, live.publishedAt].every(value => Number.isFinite(Date.parse(value)))) return;
  const url = safeHttps(live.streamUrl);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Blog Hub//Central de Comunicacoes//PT-BR',
    'BEGIN:VEVENT', 'UID:live-' + live.id + '@blog-hub.example.invalid', 'DTSTAMP:' + instant(live.publishedAt),
    'DTSTART:' + instant(live.startsAt), 'DTEND:' + instant(live.endsAt), 'SUMMARY:' + text(live.title),
    'DESCRIPTION:' + text(live.description), ...(url ? ['URL:' + url] : []), 'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
