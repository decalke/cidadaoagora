import html
import json
import re
from datetime import datetime, timezone, timedelta
from pathlib import Path
from scripts.editorial_images import image_for

ROOT = Path(__file__).resolve().parents[1]
BRT = timezone(timedelta(hours=-3))
MESES_PT = [
    '', 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

ALLOWED_SOURCES = (
    'https://agenciabrasil.ebc.com.br/',
    'https://www.camara.leg.br/',
    'https://www12.senado.leg.br/',
    'https://www.gov.br/',
    'https://www.stf.jus.br/',
    'https://www.tse.jus.br/',
    'https://www.bcb.gov.br/',
)

RELATED_TOOLS = [
    (['reforma tributaria', 'cbs', 'ibs', 'pis/cofins', 'imposto seletivo', 'cesta basica'],
     'Simulador da Reforma Tributária 2027',
     'Estime o impacto da CBS, da Cesta Básica zerada e do Cashback no seu orçamento.',
     '/servicos/simulador-reforma-tributaria-2027'),
    (['mei', 'cnpj', 'microempreendedor', 'simples nacional'],
     'Consulta CNPJ e MEI',
     'Verifique situação cadastral, CNAE e dados públicos de empresas sem cadastro.',
     '/servicos/consulta-mei-cnpj'),
    (['salario minimo', 'rescisao', 'clt', 'demissao', 'fgts', 'ferias', '13o', 'decimo terceiro'],
     'Calculadora de Rescisão CLT',
     'Calcule verbas rescisórias, férias, 13º e multa estimada do FGTS.',
     '/servicos/calculadora-rescisao-clt'),
    (['inss', 'aposentadoria', 'abono salarial', 'pis', 'pasep', 'beneficio'],
     'Calendário PIS/Pasep e Direitos',
     'Consulte regras de abono salarial e organize seus prazos e vencimentos.',
     '/servicos/agenda-cidada'),
    (['receita federal', 'malha fina', 'imposto de renda', 'irpf', 'restituicao', 'cpf'],
     'Validador de CPF e Região Fiscal',
     'Confira os dígitos verificadores e identifique a região fiscal do CPF.',
     '/servicos/validador-cpf'),
    (['aluguel', 'moradia', 'habitacao', 'ipca', 'igp-m'],
     'Calculadora de Reajuste de Aluguel',
     'Simule o reajuste anual pelo IPCA ou IGP-M conforme a Lei do Inquilinato.',
     '/servicos/calculadora-reajuste-aluguel'),
    (['conta de luz', 'energia', 'bandeira verde', 'bandeira vermelha', 'tarifa'],
     'Calculadora de Consumo de Energia',
     'Estime kWh e gasto mensal por aparelho com a tarifa da sua conta.',
     '/servicos/consumo-energia'),
    (['chuva', 'enchente', 'clima', 'tempo', 'defesa civil', 'calor', 'inmet'],
     'Monitoramento do Clima e Alertas',
     'Acompanhe previsão e avisos oficiais INMET e NOAA em tempo real.',
     '/clima/'),
]


def format_date_ptbr(value):
    if not value:
        return ''
    s = str(value).strip()
    try:
        dt = datetime.fromisoformat(s.replace('Z', '+00:00'))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        dt_br = dt.astimezone(BRT)
        return f'{dt_br.day} de {MESES_PT[dt_br.month]} de {dt_br.year}, às {dt_br.hour:02d}h{dt_br.minute:02d} (horário de Brasília)'
    except Exception:
        return s


def pick_related_tool(item):
    import unicodedata
    raw = ' '.join(str(item.get(k, '')) for k in ('titulo', 'resumo', 'categoria'))
    norm = unicodedata.normalize('NFKD', raw).encode('ascii', 'ignore').decode().lower()
    for keywords, title, desc, href in RELATED_TOOLS:
        if any(k in norm for k in keywords):
            return {'title': title, 'desc': desc, 'href': href}
    return None


def _clean_source_url(url):
    u = str(url or '').strip()
    return u if u.startswith(ALLOWED_SOURCES) else ''


def render(item, folder):
    illustration = image_for(item)
    title_raw = str(item.get('titulo', '')).strip()
    title = html.escape(title_raw)
    original = _clean_source_url(item.get('link_oficial', ''))
    source_link = (
        f'<a href="{html.escape(original, quote=True)}" target="_blank" rel="noopener noreferrer">'
        f'Consultar a publicação de origem ↗</a>'
        if original
        else 'A fonte original não foi identificada neste registro.'
    )
    edited = bool(item.get('editorial_v4', False))
    human_reviewed = bool(item.get('revisado_humanamente', False))
    date_iso = str(item.get('coletado_em', '')).strip()
    date_ptbr = format_date_ptbr(date_iso)

    if human_reviewed:
        status_text = 'Matéria revisada pela redação do Cidadão Agora. Confira também a fonte original.'
    elif edited:
        status_text = 'Síntese automatizada com auxílio de IA, sem revisão humana garantida. Confira os fatos na fonte original.'
    else:
        status_text = 'Acervo em revisão editorial. O texto anteriormente republicado foi retirado desta página.'

    body = (
        item.get('corpo_html', '')
        if edited
        else '<p>Estamos reorganizando o acervo para oferecer informação com contexto e atribuição clara. Enquanto esta matéria não passa pelo novo processo, consulte a publicação de origem.</p>'
    )

    page_file = item.get('pagina_local', item['slug'] + '.html')
    slug_no_ext = re.sub(r'\.html$', '', page_file)
    canonical_url = f'https://cidadaoagora.com.br/{folder}/{slug_no_ext}'
    description_raw = item.get('resumo', '') if edited else 'Item do acervo em revisão editorial. Consulte a publicação original.'
    description = html.escape(description_raw, quote=True)
    source_name = html.escape(item.get('fonte', 'Publicação identificada no link de origem'))
    editoria_href = '/conteudo/politica' if folder == 'politica' else '/conteudo/noticias'
    editoria_label = 'Política' if folder == 'politica' else 'Notícias'

    tool = pick_related_tool(item) if edited else None
    action_box = ''
    if tool:
        action_box = (
            f'<aside class="v4-action-box" aria-label="O que fazer agora">'
            f'<p class="v4-label">O que fazer agora</p>'
            f'<h3>{html.escape(tool["title"])}</h3>'
            f'<p>{html.escape(tool["desc"])}</p>'
            f'<a class="v4-btn" href="{html.escape(tool["href"], quote=True)}">Abrir ferramenta gratuita ↗</a>'
            f'</aside>'
        )

    json_ld = ''
    if edited and original and date_iso:
        ld_obj = {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            'headline': title_raw,
            'description': description_raw,
            'mainEntityOfPage': canonical_url,
            'datePublished': date_iso,
            'dateModified': date_iso,
            'image': [f'https://cidadaoagora.com.br{illustration["src"]}'],
            'author': {
                '@type': 'Organization',
                'name': 'Cidadão Agora (síntese automatizada com IA)' if not human_reviewed else 'Redação Cidadão Agora',
            },
            'publisher': {
                '@type': 'Organization',
                'name': 'Cidadão Agora',
                'url': 'https://cidadaoagora.com.br/',
                'logo': {
                    '@type': 'ImageObject',
                    'url': 'https://cidadaoagora.com.br/apple-touch-icon.png',
                },
            },
            'isBasedOn': original,
        }
        json_ld = f'<script type="application/ld+json">{json.dumps(ld_obj, ensure_ascii=False)}</script>'

    date_html = f'<time datetime="{html.escape(date_iso, quote=True)}">{html.escape(date_ptbr)}</time>' if date_ptbr else ''
    meta_parts = [f'<strong>Fonte:</strong> {source_name}']
    if date_html:
        meta_parts.append(f'<strong>Publicado em:</strong> {date_html}')
    meta_parts.append(source_link)
    meta_line = ' · '.join(meta_parts)

    robots_tag = '' if edited else '<meta name="robots" content="noindex,follow">'
    destaques = item.get('destaques_html', '') if edited else ''

    content = (
        f'<!doctype html><html lang="pt-BR"><head>'
        f'<meta charset="utf-8">'
        f'<meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<title>{title} | Cidadão Agora</title>'
        f'<meta name="description" content="{description}">'
        f'<link rel="canonical" href="{canonical_url}">'
        f'{robots_tag}'
        f'<link rel="icon" href="/favicon.svg">'
        f'<link rel="stylesheet" href="/assets/v4/v4.css?v=5.5">'
        f'<script defer src="/assets/v4/v4-shell.js?v=5.5"></script>'
        f'{json_ld}'
        f'</head><body>'
        f'<main class="v4-article v4-width">'
        f'<a href="{editoria_href}" class="v4-label">← Voltar à editoria de {editoria_label}</a>'
        f'<p class="v4-label">{html.escape(item.get("categoria", "Informação pública"))}</p>'
        f'<h1>{title}</h1>'
        f'<p class="v4-article-deck">{html.escape(item.get("resumo", "")) if edited else "Este conteúdo faz parte do acervo do portal."}</p>'
        f'<div class="v4-editorial-note">'
        f'<p>{meta_line}</p>'
        f'<p class="v4-editorial-status">{status_text}</p>'
        f'</div>'
        f'<figure>'
        f'<img src="{html.escape(illustration["src"], quote=True)}" alt="{html.escape(illustration["alt"], quote=True)}" width="1200" height="675">'
        f'<figcaption>{html.escape(illustration["caption"])}</figcaption>'
        f'</figure>'
        f'<div class="v4-article-body">{destaques}{body}</div>'
        f'{action_box}'
        f'<div class="v4-editorial-note">'
        f'<p><strong>Fonte oficial:</strong> {source_name}. {source_link}</p>'
        f'<p>Encontrou algum erro? Escreva para <a href="mailto:redacao@cidadaoagora.com.br">redacao@cidadaoagora.com.br</a>. '
        f'O Cidadão Agora é um portal privado e independente — não é site do governo.</p>'
        f'</div>'
        f'</main></body></html>'
    )
    return content


def write(item, folder):
    target = ROOT / folder / item.get('pagina_local', item['slug'] + '.html')
    target.write_text(render(item, folder), encoding='utf-8')
