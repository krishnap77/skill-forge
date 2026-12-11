import { NextRequest, NextResponse } from 'next/server';
import { parseResumePdf } from '@/lib/gemini/geminiService';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('resume') as File | null;
    const extractedText = (formData.get('resumeText') as string | null) || '';

    if (!file && !extractedText) {
      return NextResponse.json({ error: 'No resume file provided' }, { status: 400 });
    }

    let base64Pdf = '';
    if (file) {
      const arrayBuffer = await file.arrayBuffer();
      base64Pdf = Buffer.from(arrayBuffer).toString('base64');
    }

    const parsedData = await parseResumePdf(base64Pdf, extractedText);
    return NextResponse.json({ data: parsedData }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse resume';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}