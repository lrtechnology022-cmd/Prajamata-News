/** E-paper PDFs are uploaded and served in pieces of this size (fits serverless request/response limits). */
export const EPAPER_CHUNK_SIZE = 3 * 1024 * 1024;
export const EPAPER_MAX_CHUNKS = 100; // ~300 MB
