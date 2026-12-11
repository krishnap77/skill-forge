import { NextRequest, NextResponse } from 'next/server';
import { evaluateInterviewTranscript } from '@/lib/gemini/geminiService';

export async function POST(req: NextRequest) {
  try {
    const { role, customTopics, language, transcripts } = await req.json();

    if (!transcripts || !Array.isArray(transcripts)) {
      return NextResponse.json({ error: 'Transcripts array is required' }, { status: 400 });
    }

    const evaluation = await evaluateInterviewTranscript(
      role || 'Full-Stack SDE-1',
      customTopics || '',
      language || 'Hinglish',
      transcripts
    );

    return NextResponse.json({ data: evaluation }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to evaluate transcript';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}