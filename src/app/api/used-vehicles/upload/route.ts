import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'used-vehicles');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    let rcCopyUrl = '';
    const rcFile = formData.get('rcCopy');
    if (rcFile && typeof rcFile === 'object' && 'arrayBuffer' in rcFile) {
      const f = rcFile as File;
      const ext = path.extname(f.name || '') || '.pdf';
      const fileName = `rc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
      const buf = Buffer.from(await f.arrayBuffer());
      fs.writeFileSync(path.join(uploadDir, fileName), buf);
      rcCopyUrl = `/uploads/used-vehicles/${fileName}`;
    }

    const photoUrls: string[] = [];
    const photos = formData.getAll('photos');
    for (const item of photos) {
      if (item && typeof item === 'object' && 'arrayBuffer' in item) {
        const f = item as File;
        const ext = path.extname(f.name || '') || '.jpg';
        const fileName = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
        const buf = Buffer.from(await f.arrayBuffer());
        fs.writeFileSync(path.join(uploadDir, fileName), buf);
        photoUrls.push(`/uploads/used-vehicles/${fileName}`);
      }
    }

    return NextResponse.json({
      success: true,
      rcCopyUrl,
      photoUrls,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Upload failed' },
      { status: 500 }
    );
  }
}
