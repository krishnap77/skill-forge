import { NextRequest, NextResponse } from 'next/server';
import { evaluateDSACode } from '@/lib/gemini/geminiService';

export async function POST(req: NextRequest) {
  try {
    const {
      problemTitle,
      problemDescription,
      language,
      code,
      starterCode,
      solutionCode,
      testCases,
      customInput,
    } = await req.json();

    if (!problemTitle || !language || !code) {
      return NextResponse.json(
        { error: 'Problem title, language, and code are required' },
        { status: 400 }
      );
    }

    const evaluation = await evaluateDSACode(
      problemTitle,
      language,
      code,
      testCases,
      customInput,
      starterCode,
      solutionCode,
      problemDescription
    );

    return NextResponse.json({ data: evaluation }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to evaluate code';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}