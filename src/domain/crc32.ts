const TABLE = new Uint32Array(256)

for (let index = 0; index < 256; index += 1) {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  }
  TABLE[index] = value >>> 0
}

/**
 * 与旧版 `crc32` 实现保持相同的返回值（UTF-8 字节 + 标准 CRC32，无符号 32 位）。
 */
export function crc32(input: string): number {
  const bytes = new TextEncoder().encode(input)
  let crc = 0xffffffff

  for (const byte of bytes) {
    crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }

  return (crc ^ 0xffffffff) >>> 0
}
