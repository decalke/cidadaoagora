/**
 * Ponto único de atualização para parâmetros oficiais (INSS, IRRF, Salário Mínimo, MEI).
 * NÃO invente valores de 2027: atualize este arquivo apenas quando publicados oficialmente
 * no Diário Oficial da União / Receita Federal / Ministério da Previdência.
 */
window.CIDADAO_PARAMETROS = {
  anoReferenciaVigente: 2026,
  status2027: 'aguardando_confirmacao_oficial',
  aviso2027: 'Referência vigente de 2026. Os valores definitivos de 2027 ainda dependem de publicação oficial no Diário Oficial da União.',
  salarioMinimo: 1621.00,
  mei: {
    limiteAnualGeral: 81000.00,
    limiteAnualCaminhoneiro: 251600.00,
    aliquotaInssGeral: 0.05,
    aliquotaInssCaminhoneiro: 0.12,
    icms: 1.00,
    iss: 5.00,
  },
  inssFaixas: [
    [1621.00, 0.075],
    [2902.84, 0.09],
    [4354.27, 0.12],
    [8475.55, 0.14],
  ],
  irrf: {
    deducaoDependente: 189.59,
    descontoSimplificado: 607.20,
    faixas: [
      [2428.80, 0.00, 0.00],
      [2826.65, 0.075, 182.16],
      [3751.05, 0.15, 394.16],
      [4664.68, 0.225, 675.49],
      [Infinity, 0.275, 908.73],
    ],
  },
  seguroDesemprego: {
    piso: 1621.00,
    faixa1: 2138.76,
    faixa2: 3564.96,
    teto: 2424.11,
  },
  fontesOficiais: {
    irrf: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas',
    mei: 'https://www.gov.br/empresas-e-negocios/pt-br/empreendedor',
    seguroDesemprego: 'https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego',
    inss: 'https://www.gov.br/inss/pt-br',
  },
};
