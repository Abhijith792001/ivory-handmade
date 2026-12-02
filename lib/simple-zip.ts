/**
 * Simple ZIP generator using standard uncompressed ZIP specification (store mode).
 * Compatible with all OS unzip utilities (Windows Explorer, macOS Archive Utility, unzip command).
 */

function makeCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xedb88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[n] = c >>> 0;
  }
  return table;
}

const crcTable = makeCrcTable();

function calculateCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  filename: string;
  data: Uint8Array;
}

export function createZipArchive(files: ZipEntry[]): Uint8Array {
  const localHeaders: Uint8Array[] = [];
  const centralHeaders: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const filenameBytes = new TextEncoder().encode(file.filename);
    const crc = calculateCrc32(file.data);
    const size = file.data.length;

    // Local file header (30 bytes + name length + data)
    const localHeader = new Uint8Array(30 + filenameBytes.length + size);
    const view = new DataView(localHeader.buffer);

    view.setUint32(0, 0x04034b50, true); // Local file header signature
    view.setUint16(4, 20, true); // Version needed to extract
    view.setUint16(6, 0, true); // General purpose bit flag
    view.setUint16(8, 0, true); // Compression method (0 = uncompressed store)
    view.setUint16(10, 0, true); // Last mod time
    view.setUint16(12, 0, true); // Last mod date
    view.setUint32(14, crc, true); // CRC-32
    view.setUint32(18, size, true); // Compressed size
    view.setUint32(22, size, true); // Uncompressed size
    view.setUint16(26, filenameBytes.length, true); // File name length
    view.setUint16(28, 0, true); // Extra field length

    localHeader.set(filenameBytes, 30);
    localHeader.set(file.data, 30 + filenameBytes.length);
    localHeaders.push(localHeader);

    // Central directory header (46 bytes + name length)
    const centralHeader = new Uint8Array(46 + filenameBytes.length);
    const cView = new DataView(centralHeader.buffer);

    cView.setUint32(0, 0x02014b50, true); // Central directory file header signature
    cView.setUint16(4, 20, true); // Version made by
    cView.setUint16(6, 20, true); // Version needed to extract
    cView.setUint16(8, 0, true); // General purpose bit flag
    cView.setUint16(10, 0, true); // Compression method (0)
    cView.setUint16(12, 0, true); // Last mod time
    cView.setUint16(14, 0, true); // Last mod date
    cView.setUint32(16, crc, true); // CRC-32
    cView.setUint32(20, size, true); // Compressed size
    cView.setUint32(24, size, true); // Uncompressed size
    cView.setUint16(28, filenameBytes.length, true); // File name length
    cView.setUint16(30, 0, true); // Extra field length
    cView.setUint16(32, 0, true); // File comment length
    cView.setUint16(34, 0, true); // Disk number start
    cView.setUint16(36, 0, true); // Internal file attributes
    cView.setUint32(38, 0, true); // External file attributes
    cView.setUint32(42, offset, true); // Relative offset of local header

    centralHeader.set(filenameBytes, 46);
    centralHeaders.push(centralHeader);

    offset += localHeader.length;
  }

  // End of central directory record (22 bytes)
  const centralDirSize = centralHeaders.reduce((sum, h) => sum + h.length, 0);
  const endRecord = new Uint8Array(22);
  const eView = new DataView(endRecord.buffer);

  eView.setUint32(0, 0x06054b50, true); // End of central dir signature
  eView.setUint16(4, 0, true); // Number of this disk
  eView.setUint16(6, 0, true); // Disk where central directory starts
  eView.setUint16(8, files.length, true); // Number of central directory records on this disk
  eView.setUint16(10, files.length, true); // Total number of central directory records
  eView.setUint32(12, centralDirSize, true); // Size of central directory
  eView.setUint32(16, offset, true); // Offset of start of central directory
  eView.setUint16(20, 0, true); // Comment length

  const totalLength = offset + centralDirSize + 22;
  const result = new Uint8Array(totalLength);

  let currentPos = 0;
  for (const h of localHeaders) {
    result.set(h, currentPos);
    currentPos += h.length;
  }
  for (const c of centralHeaders) {
    result.set(c, currentPos);
    currentPos += c.length;
  }
  result.set(endRecord, currentPos);

  return result;
}
