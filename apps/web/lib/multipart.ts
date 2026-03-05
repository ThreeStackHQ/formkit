import type { NextRequest } from 'next/server';
import Busboy from 'busboy';

export interface FileEntry {
  fieldname: string;
  filename: string;
  buffer: Buffer;
  mimeType: string;
}

export interface ParsedMultipart {
  fields: Record<string, string>;
  files: FileEntry[];
}

export async function parseMultipart(req: NextRequest): Promise<ParsedMultipart> {
  return new Promise((resolve, reject) => {
    const fields: Record<string, string> = {};
    const files: FileEntry[] = [];
    const contentType = req.headers.get('content-type') ?? '';

    const bb = Busboy({ headers: { 'content-type': contentType } });

    bb.on('field', (name: string, value: string) => {
      fields[name] = value;
    });

    bb.on('file', (fieldname: string, stream: NodeJS.ReadableStream, info: { filename: string; mimeType: string }) => {
      const { filename, mimeType } = info;
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.on('end', () => {
        files.push({ fieldname, filename, buffer: Buffer.concat(chunks), mimeType });
      });
    });

    bb.on('finish', () => resolve({ fields, files }));
    bb.on('error', (err: Error) => reject(err));

    req
      .arrayBuffer()
      .then((ab) => {
        bb.write(Buffer.from(ab));
        bb.end();
      })
      .catch(reject);
  });
}
