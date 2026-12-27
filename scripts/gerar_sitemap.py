#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerador Dinâmico e Automatizado de Sitemap XML para Cidadão Agora.
Inclui apenas páginas reais com conteúdo próprio, URLs canônicas sem .html
e sem páginas finas/redirecionadas ou marcadas como noindex.
"""

import os
import glob
from pathlib import Path
from html.parser import HTMLParser
from datetime import datetime

DOMINIO_BASE = "https://cidadaoagora.com.br"

EXCLUDED_SERVICOS = {
    "consulta-mei-gratis",
    "como-saber-se-cnpj-ta-ativo",
    "validar-cpf-online",
    "como-descobrir-estado-do-cpf",
    "calcular-demissao-sem-justa-causa",
    "consulta-placa-com-foto",
}


class RobotsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("name", "").lower() == "robots":
            if "noindex" in attrs.get("content", "").lower():
                self.noindex = True


def is_noindex(path):
    text = Path(path).read_text(encoding="utf-8", errors="ignore")
    parser = RobotsParser()
    parser.feed(text)
    return parser.noindex


def formatar_data_mtime(caminho):
    try:
        mtime = os.path.getmtime(caminho)
        return datetime.fromtimestamp(mtime).strftime("%Y-%m-%d")
    except Exception:
        return datetime.now().strftime("%Y-%m-%d")


def gerar_sitemap():
    urls = []
    seen = set()

    def add(loc, path, freq, prio):
        if loc in seen:
            return
        seen.add(loc)
        urls.append({
            "loc": loc,
            "lastmod": formatar_data_mtime(path),
            "changefreq": freq,
            "priority": prio,
        })

    # 1. Página Inicial
    if os.path.exists("index.html"):
        add(f"{DOMINIO_BASE}/", "index.html", "daily", "1.0")

    # 2. Serviços ao Cidadão (apenas ferramentas reais, sem satélites duplicadas)
    for f in sorted(glob.glob("servicos/*.html")):
        slug = os.path.basename(f).replace(".html", "")
        if slug in EXCLUDED_SERVICOS:
            continue
        if is_noindex(f):
            continue
        add(f"{DOMINIO_BASE}/servicos/{slug}", f, "weekly", "0.9")

    # 3. Guias Práticos e Clima
    for pasta, prio, freq in [("guias", "0.85", "weekly"), ("clima", "0.8", "daily")]:
        if not os.path.exists(pasta):
            continue
        for path in sorted(Path(pasta).rglob("*.html")):
            if is_noindex(path):
                continue
            relative = path.as_posix()
            rota = relative[:-10] if relative.endswith("index.html") else relative[:-5]
            add(f"{DOMINIO_BASE}/{rota}", path, freq, prio)

    # 4. Hubs Institucionais e de Conteúdo
    for f in sorted(glob.glob("conteudo/*.html")):
        if is_noindex(f):
            continue
        slug = os.path.basename(f).replace(".html", "")
        add(f"{DOMINIO_BASE}/conteudo/{slug}", f, "weekly", "0.75")

    # 5. Matérias editoriais publicáveis (URL limpa sem .html)
    pastas_noticias = [
        ("noticias", "0.65", "weekly"),
        ("politica", "0.65", "weekly"),
        ("atualidades", "0.65", "weekly"),
    ]

    for pasta, prio, freq in pastas_noticias:
        if not os.path.exists(pasta):
            continue
        for f in sorted(glob.glob(f"{pasta}/*.html")):
            nome_arquivo = os.path.basename(f)
            if nome_arquivo == "index.html":
                continue
            if is_noindex(f):
                continue
            slug = nome_arquivo[:-5]
            add(f"{DOMINIO_BASE}/{pasta}/{slug}", f, freq, prio)

    xml_linhas = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for item in urls:
        xml_linhas.append("  <url>")
        xml_linhas.append(f"    <loc>{item['loc']}</loc>")
        xml_linhas.append(f"    <lastmod>{item['lastmod']}</lastmod>")
        xml_linhas.append(f"    <changefreq>{item['changefreq']}</changefreq>")
        xml_linhas.append(f"    <priority>{item['priority']}</priority>")
        xml_linhas.append("  </url>")
    xml_linhas.append("</urlset>")

    Path("sitemap.xml").write_text("\n".join(xml_linhas), encoding="utf-8")
    print(f"[OK] sitemap.xml gerado com sucesso! Total de URLs indexadas: {len(urls)}")


if __name__ == "__main__":
    gerar_sitemap()
