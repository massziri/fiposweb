export const validAccountingId = v => typeof v === 'string' && /^(?:fipos-acc-[a-f0-9-]{36}|[A-Za-z0-9_-]{1,128})$/.test(v);
