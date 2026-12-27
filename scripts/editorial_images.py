"""Banco próprio de ilustrações temáticas com regra de segurança editorial.

- Tragédias, mortes, crimes, incêndios, desabamentos e desastres usam SEMPRE
  imagem sóbria e neutra (/assets/v4/editorial/nota-neutra.svg).
- Alt e legenda descrevem a imagem real. Se não retratar o fato, informam isso
  explicitamente.
- Se não houver correspondência temática clara, usa imagem neutra do portal.
"""
import re
import unicodedata

NEUTRAL_IMAGE = {
    'src': '/assets/v4/editorial/nota-neutra.svg',
    'alt': 'Imagem neutra institucional do portal Cidadão Agora; não retrata o local nem os fatos noticiados.',
    'caption': 'Imagem neutra institucional do portal. Não retrata o local, as pessoas ou os fatos noticiados.',
    'is_neutral': True,
}

SENSITIVE_TERMS = [
    r'\bincendio\w*', r'\bchamas\b', r'\bmorte\w*', r'\bmorto\w*', r'\bmorta\w*',
    r'\bferid[oa]\w*', r'\bdesabament\w*', r'\bdesmoron\w*', r'\bacidente\w*',
    r'\bassassin\w*', r'\bhomicid\w*', r'\bcrime\w*', r'\bcriminal\w*',
    r'\broubo\w*', r'\bfurto\w*', r'\bsequestr\w*', r'\batentad\w*',
    r'\bpris[ao]o\w*', r'\bpres[oa]\w*', r'\bpolicia\w*', r'\bpolicial\b',
    r'\boperacao policial\b', r'\bconfronto\w*', r'\btirotei\w*',
    r'\bcorpo\b', r'\bcorpos\b', r'\bvitima\w*', r'\btragedia\w*',
    r'\balerta de enchente\b', r'\binundac\w*', r'\benchente\w*', r'\bsoterra\w*',
    r'\bobstruc\w* de cameras\b', r'\bameaca\w*', r'\bindici\w*',
]

ILLUSTRATIONS = {
    'comercio': (
        'Ilustração de comércio local brasileiro',
        ['balanca comercial', 'exporta', 'importa', 'varejo', 'comercio', 'loja', 'mei', 'mercado', 'presente', 'consumidor', 'troca e devolucao'],
        '/assets/v4/editorial/comercio.webp',
    ),
    'economia': (
        'Ilustração temática de economia e orçamento doméstico',
        ['dolar', 'juros', 'inflacao', 'ibovespa', 'selic', 'economia', 'salario minimo', 'orcamento', 'pix', 'receita federal', 'malha fina', 'tributar', 'imposto', 'bolsa familia', 'abono'],
        '/assets/v4/editorial/economia.webp',
    ),
    'instituicoes': (
        'Ilustração de arquitetura pública institucional brasileira',
        ['ministerio', 'presidente', 'senado', 'senador', 'congresso', 'camara', 'posse presidencial', 'governo', 'deputad', 'politica', 'decreto', 'recesso parlamentar'],
        '/assets/v4/editorial/instituicoes.webp',
    ),
    'justica': (
        'Ilustração temática de justiça, livros e direito',
        ['tribunal', 'supremo', 'stf', 'tse', 'pgr', 'sumula', 'julgamento', 'acordo', 'colaboracao', 'indeniza', 'justica', 'estatuto', 'resolucao', 'lei '],
        '/assets/v4/editorial/justica.webp',
    ),
    'moradia': (
        'Ilustração de bairro residencial brasileiro',
        ['moradia', 'habitacion', 'minha casa', 'rural', 'quilombol', 'residencia'],
        '/assets/v4/editorial/moradia.webp',
    ),
    'saude': (
        'Ilustração temática de saúde e atendimento médico',
        ['medic', 'saude', 'hospital', 'sus', 'exame', 'vacina', 'suplemento alimentar'],
        '/assets/v4/editorial/saude.webp',
    ),
    'clima': (
        'Paisagem brasileira entre sol e nuvens de chuva',
        ['energia solar', 'bandeira verde', 'clima', 'ambient', 'previsao do tempo', 'chuva', 'seca', 'calor'],
        '/assets/v4/clima-brasil.webp',
    ),
}

def _normalize(text):
    return unicodedata.normalize('NFKD', str(text or '')).encode('ascii', 'ignore').decode().lower()

def is_sensitive_article(item):
    text = _normalize(' '.join(str(item.get(k, '')) for k in ('titulo', 'resumo')))
    return any(re.search(pat, text) for pat in SENSITIVE_TERMS)

def image_for(item):
    if is_sensitive_article(item):
        return dict(NEUTRAL_IMAGE)

    text = _normalize(' '.join(str(item.get(k, '')) for k in ('titulo', 'resumo', 'categoria')))
    weights = {'comercio': 2, 'economia': 2, 'instituicoes': 1, 'justica': 2, 'moradia': 3, 'saude': 3, 'clima': 3}
    scores = {
        key: weights[key] * sum(1 for term in terms if term in text)
        for key, (_, terms, _) in ILLUSTRATIONS.items()
    }
    topic = max(scores, key=scores.get)
    if scores[topic] < 2:
        return dict(NEUTRAL_IMAGE)

    subject, _, src = ILLUSTRATIONS[topic]
    return {
        'src': src,
        'alt': f'{subject}. Ilustração conceitual gerada por IA; não retrata o fato noticiado.',
        'caption': f'{subject} — imagem ilustrativa gerada por IA. Não retrata o acontecimento noticiado.',
        'is_neutral': False,
    }
