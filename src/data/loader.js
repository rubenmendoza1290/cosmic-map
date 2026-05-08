/**
 * Load a catalog binary written by preprocess/process_*.py.
 * Format: [N : uint32 LE] then N x stride x float32.
 *
 * Returns { count, stride, data: Float32Array of length count*stride }.
 */
export async function loadCatalogBinary(url, stride) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`fetch ${url}: ${r.status}`);
  const buf = await r.arrayBuffer();
  const count = new DataView(buf).getUint32(0, true);
  const expectedBytes = 4 + count * stride * 4;
  if (buf.byteLength !== expectedBytes) {
    throw new Error(
      `${url}: expected ${expectedBytes} bytes for stride=${stride} count=${count}, got ${buf.byteLength}`,
    );
  }
  const data = new Float32Array(buf, 4, count * stride);
  return { count, stride, data };
}
