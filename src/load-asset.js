// Share decoded geographic assets between the renderer and collision code.
const cache = new Map();

async function fetchAsset(url, kind) {
  if (typeof DecompressionStream === 'function') {
    const packed = new URL(url);
    packed.pathname += '.gz';
    try {
      const response = await fetch(packed);
      if (response.ok) {
        const bytes = await response.arrayBuffer();
        const header = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
        if (header[0] === 0x1f && header[1] === 0x8b) {
          const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
          return await new Response(stream)[kind]();
        }
        // Some hosts serve .gz files with Content-Encoding. Fetch has already
        // decompressed those. A normal 200 HTML fallback must not become a mesh.
        if (/\bgzip\b/i.test(response.headers.get('content-encoding') || '') &&
            !/text\/html/i.test(response.headers.get('content-type') || '')) {
          return kind === 'arrayBuffer' ? bytes : JSON.parse(new TextDecoder().decode(bytes));
        }
      }
    } catch {
      // A missing or damaged compact asset can be retried using its original.
    }
  }
  const response = await fetch(url);
  if (!response.ok || /text\/html/i.test(response.headers.get('content-type') || '')) {
    throw new Error(`Could not load ${url.pathname} (HTTP ${response.status})`);
  }
  return response[kind]();
}

export async function loadAsset(relativeUrl, kind) {
  if (kind !== 'json' && kind !== 'arrayBuffer') throw new TypeError('Unsupported asset type');
  const url = new URL(relativeUrl, globalThis.document?.baseURI ?? globalThis.location?.href);
  const key = `${kind} ${url.href}`;
  if (!cache.has(key)) {
    const pending = fetchAsset(url, kind).catch(error => {
      cache.delete(key);
      throw error;
    });
    cache.set(key, pending);
  }
  return cache.get(key);
}
