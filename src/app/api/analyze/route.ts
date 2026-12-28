import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildUserPrompt, SYSTEM_PROMPT } from '@/lib/ai-prompt';
import { buildDemoReport } from '@/lib/demo-report';
import { HairReportSchema } from '@/lib/report-schema';

const RequestSchema = z.object({
  clientName: z.string().optional().default(''),
  salonServices: z.array(z.string()).optional().default([]),
  photos: z
    .array(
      z.object({
        slot: z.string(),
        label: z.string(),
        mimeType: z.string(),
        dataUrl: z.string(),
      }),
    )
    .optional()
    .default([]),
  questionnaire: z.object({
    chemicalHistory: z.array(z.string()),
    lastChemicalTime: z.string().optional().default(''),
    heatFrequency: z.string(),
    washesPerWeek: z.string(),
    rootOiliness: z.string(),
    dryness: z.string(),
    breakageOrHairLoss: z.string(),
    dandruffOrItching: z.boolean().nullable(),
    currentProducts: z.string().optional().default(''),
    mainGoal: z.string(),
    budget: z.string(),
    allergies: z.string().optional().default(''),
  }),
});

function extractJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido.' },
      { status: 400 },
    );
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Dados incompletos para análise. Revise o questionário.' },
      { status: 400 },
    );
  }

  const { clientName, photos, questionnaire, salonServices } = parsed.data;
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();

  // Regra inegociável: sem chave ou sem modelo -> modo demonstração identificado
  if (!apiKey || !model) {
    return NextResponse.json({
      mode: 'demo',
      demoReason:
        'Chave de IA ou modelo não configurados no servidor. Exibindo relatório realista de exemplo.',
      report: buildDemoReport({ clientName, questionnaire, salonServices }),
    });
  }

  const userPrompt = buildUserPrompt({
    clientName,
    questionnaire,
    photoCount: photos.length,
    salonServices,
  });

  try {
    let rawText = '';

    if (provider === 'openai') {
      const content: Array<Record<string, unknown>> = [
        { type: 'text', text: userPrompt },
        ...photos.map((photo) => ({
          type: 'image_url',
          image_url: { url: photo.dataUrl },
        })),
      ];

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error(`API retornou status ${res.status}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content ?? '';
    } else {
      const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];
      for (const photo of photos) {
        const [, base64] = photo.dataUrl.split(',');
        if (!base64) continue;
        parts.push({
          inline_data: {
            mime_type: photo.mimeType || 'image/jpeg',
            data: base64,
          },
        });
      }

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`API retornou status ${res.status}`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    }

    const validated = HairReportSchema.safeParse(extractJson(rawText));
    if (!validated.success) {
      throw new Error('Resposta da IA fora do esquema esperado.');
    }

    const report = validated.data;
    if (questionnaire.dandruffOrItching === true) {
      const alert =
        'Relato de caspa ou coceira: recomendamos avaliação com dermatologista (ferramenta de apoio cosmético, não diagnóstico médico).';
      if (!report.warningSigns.some((w) => w.toLowerCase().includes('dermatologista'))) {
        report.warningSigns.unshift(alert);
      }
    }

    return NextResponse.json({
      mode: 'ai',
      report,
    });
  } catch {
    return NextResponse.json({
      mode: 'demo',
      demoReason:
        'Não foi possível concluir a análise pela IA agora. Para não travar a demonstração, exibimos um relatório de exemplo.',
      report: buildDemoReport({ clientName, questionnaire, salonServices }),
    });
  }
}
