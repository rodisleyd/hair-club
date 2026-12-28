import type { HairReport } from './report-schema';
import type { HairQuestionnaire } from './types';

export function buildDemoReport(params: {
  clientName?: string;
  questionnaire?: Partial<HairQuestionnaire>;
  salonServices?: string[];
  curlPatternOverride?: string;
  confidenceOverride?: 'alta' | 'média' | 'baixa';
}): HairReport {
  const q = params.questionnaire;
  const goal = q?.mainGoal || 'Definição de cachos e hidratação';
  const hasDandruff = q?.dandruffOrItching === true;
  const highBreakage = q?.breakageOrHairLoss === 'Bastante';
  const highHeat =
    q?.heatFrequency === 'Toda semana' || q?.heatFrequency === 'Quase todo dia';
  const allergyText = q?.allergies?.trim();

  const curlPattern =
    params.curlPatternOverride ||
    (goal.toLowerCase().includes('cacho') ? '3B' : '2B');
  const confidence = params.confidenceOverride || 'média';

  const warningSigns = [
    'Esta análise é uma ferramenta cosmética de apoio à profissional e não substitui avaliação médica ou dermatológica.',
  ];
  if (hasDandruff) {
    warningSigns.unshift(
      'Relato de caspa ou coceira: recomendamos avaliação com dermatologista antes de iniciar ativos fortes no couro cabeludo.',
    );
  }
  if (highBreakage) {
    warningSigns.unshift(
      'Relato de quebra ou queda acentuada: vale investigar com dermatologista caso o quadro persista ou aumente.',
    );
  }

  const budgetNote = q?.budget ? q.budget.toLowerCase() : 'intermediário';
  const defaultServices =
    params.salonServices && params.salonServices.length > 0
      ? params.salonServices.slice(0, 4)
      : [
          'Hidratação profunda',
          'Cronograma capilar personalizado',
          'Corte de pontas e definição de camadas',
        ];

  return {
    hairType: {
      curlPattern,
      confidence,
      length: 'Médio (abaixo dos ombros)',
      volume: 'Médio a cheio',
      color: 'Castanho médio com leve variação nas pontas (aparente)',
      thicknessAppearance: 'Média (avaliação final deve ser confirmada presencialmente)',
    },
    observed: [
      `Padrão aparente de curvatura próximo de ${curlPattern}, com ondas/cachos mais soltos na raiz e mais marcados no comprimento.`,
      'Frizz leve a moderado na parte externa e nas pontas.',
      'Brilho suave nas mechas centrais, com aspecto um pouco mais opaco próximo às pontas.',
    ],
    inferred: [
      `Objetivo principal informado: ${goal}.`,
      q?.dryness
        ? `Nível de ressecamento relatado: ${q.dryness.toLowerCase()}.`
        : 'Tendência a ressecamento moderado no comprimento e nas pontas.',
      q?.chemicalHistory?.length
        ? `Histórico químico relatado: ${q.chemicalHistory.join(', ')}.`
        : 'Porosidade, elasticidade e histórico químico não podem ser confirmados apenas pela foto.',
      allergyText
        ? `Restrição dura informada (alergia/sensibilidade): evitar ${allergyText}.`
        : 'Nenhuma alergia relatada no questionário.',
    ],
    condition: {
      dryness: q?.dryness || 'Moderado',
      frizz: 'Leve a moderado',
      ends: 'Pontas com sinal visual de necessidade de hidratação e possível aparagem leve',
      oilinessAppearance: q?.rootOiliness || 'Normal',
      breakageSigns: q?.breakageOrHairLoss || 'Um pouco',
      notes:
        'A análise visual não substitui o toque presencial da profissional para confirmar porosidade e elasticidade real dos fios.',
    },
    priorities: [
      'Reposição regular de água (hidratação) e selagem suave das pontas.',
      highHeat
        ? 'Reduzir temperatura de fontes de calor e reforçar o protetor térmico.'
        : 'Manter finalização leve que reduza frizz sem pesar os fios.',
      'Confirmar sensibilidade e histórico químico em conversa no salão.',
    ],
    careSchedule: [
      {
        week: 1,
        focus: 'Hidratação',
        actions: [
          'Limpeza suave no couro cabeludo e máscara hidratante no comprimento.',
          'Enxágue em água morna para fria e finalização com creme leve.',
        ],
      },
      {
        week: 2,
        focus: 'Nutrição',
        actions: [
          'Máscara nutritiva com óleos vegetais leves no comprimento e pontas.',
          'Aplicar algumas gotas de óleo finalizador apenas nas pontas.',
        ],
      },
      {
        week: 3,
        focus: 'Hidratação',
        actions: [
          'Repetir hidratação suave e avaliar resposta dos fios ao toque.',
          'Evitar escovar os fios secos para preservar a definição e reduzir frizz.',
        ],
      },
      {
        week: 4,
        focus: 'Reconstrução suave',
        actions: [
          'Tratamento reconstrutor leve (sem excesso de queratina) seguido de máscara hidratante.',
          'Revisar evolução com a profissional no retorno ao salão.',
        ],
      },
    ],
    routine: {
      wash: `Lavar ${q?.washesPerWeek || '2 a 3 vezes por semana'} focando na raiz com massagem leve e sem friccionar as pontas.`,
      conditioning:
        'Aplicar condicionador ou máscara do meio às pontas, respeitando o tempo do rótulo e enxaguando bem.',
      finishing:
        'Com o cabelo úmido, aplicar leave-in ou creme de pentear mecha a mecha e amassar suavemente.',
      heatProtection: highHeat
        ? 'Uso obrigatório de protetor térmico antes de secador, chapinha ou babyliss, preferindo temperatura média.'
        : 'Sempre que usar secador ou difusor, aplicar protetor térmico e manter o jato morno.',
    },
    productRecommendations: [
      {
        category: 'shampoo',
        purpose: 'Limpar a raiz sem ressecar o comprimento.',
        characteristicsToLookFor: [
          'Limpeza suave',
          'pH equilibrado',
          ...(allergyText ? [`Sem: ${allergyText}`] : []),
        ],
        usage: 'Aplicar somente no couro cabeludo e deixar a espuma descer.',
        frequency: `${q?.washesPerWeek || '2–3'} vezes por semana`,
        budgetOptions: ['econômica', 'intermediária', 'premium'],
      },
      {
        category: 'máscara',
        purpose: 'Devolver maciez, brilho e maleabilidade às pontas.',
        characteristicsToLookFor: [
          'Ativos hidratantes e nutritivos',
          'Sem excesso de carga proteica',
          ...(allergyText ? [`Sem: ${allergyText}`] : []),
        ],
        usage: 'Enluvar comprimento e pontas após o shampoo.',
        frequency: '1 vez por semana',
        budgetOptions: ['econômica', 'intermediária', 'premium'],
      },
      {
        category: 'protetor térmico',
        purpose: `Proteger os fios do calor e ajudar no controle de frizz (preferência: ${budgetNote}).`,
        characteristicsToLookFor: [
          'Ação antifrizz leve',
          'Proteção térmica declarada no rótulo',
          ...(allergyText ? [`Sem: ${allergyText}`] : []),
        ],
        usage: 'Borrifar ou espalhar nos fios úmidos antes de secar.',
        frequency: 'Sempre que usar calor',
        budgetOptions: ['econômica', 'intermediária', 'premium'],
      },
    ],
    naturalOptions: [
      {
        name: 'Umectação leve com óleo vegetal puro (ex.: semente de uva ou coco)',
        howToUse:
          'Aplicar poucas gotas apenas no comprimento e pontas 30 minutos antes da lavagem e enxaguar bem.',
        cautions:
          'Não substitui tratamento profissional nem garante recuperação instantânea. Faça teste de toque se tiver sensibilidade.',
      },
      {
        name: 'Enxágue com água mais fria',
        howToUse:
          'Ao final do banho, finalize o enxágue com água morna para fria.',
        cautions:
          'Ajuda na aparência de brilho, mas não fecha lesões profundas do fio.',
      },
    ],
    chemicalGuidance: {
      recommendedToDiscuss: [
        'Alinhamento de expectativas para cor ou tratamento de brilho diretamente com a profissional.',
        'Avaliação presencial de elasticidade e histórico completo antes de qualquer procedimento químico.',
      ],
      avoidForNow: [
        'Processos agressivos em sequência (ex.: descoloração logo após alisamento).',
        'Procedimentos químicos caseiros sem acompanhamento.',
      ],
      patchTestReminder: true,
    },
    haircutSuggestions: [
      {
        name: 'Camadas suaves no comprimento',
        whyItFits:
          'Dá movimento, reduz peso nas pontas e ajuda na definição natural sem perder comprimento.',
        maintenance: 'Aparar a cada 8 a 12 semanas',
      },
      {
        name: 'Corte reto com leve desfiado frontal',
        whyItFits:
          'Preserva volume aparente nas pontas e facilita a rotina rápida no dia a dia.',
        maintenance: 'Aparar a cada 10 a 12 semanas',
      },
    ],
    avoid: [
      'Água muito quente durante a lavagem.',
      'Dormir com o cabelo completamente molhado.',
      'Excesso de chapinha ou secador sem proteção térmica.',
      ...(allergyText ? [`Produtos contendo: ${allergyText}.`] : []),
    ],
    salonServices: defaultServices,
    warningSigns,
    summaryForClient: `Seu cabelo apresenta ótimo potencial para ganhar mais maciez, brilho e definição com uma rotina simples de 4 semanas focada em ${goal.toLowerCase()}. Com cuidados leves em casa e acompanhamento no salão, é possível reduzir o frizz e manter as pontas saudáveis.`,
    professionalNotes:
      'Confirmar presencialmente: porosidade no teste de toque, elasticidade úmida, data real da última química e possível sensibilidade a fragrâncias antes de aplicar qualquer produto ou serviço.',
  };
}
