"""Checa dados públicos. Um erro gera falha visível no GitHub Actions após publicar as coletas boas."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def fresh(value, minutes, now):
    try:
        age = now - datetime.fromisoformat(value)
        return 0 <= age.total_seconds() < 60 * minutes
    except (ValueError, TypeError):
        return False


def check(load, now):
    statuses = {}

    def record(name, valid, partial=False):
        statuses[name] = ('parcial' if partial else 'atual') if valid else 'indisponível ou antiga'

    feed = load('avisos')
    record('INMET', fresh(feed.get('collectedAt'), 180, now) and isinstance(feed.get('alerts'), list)
           and bool(feed['alerts']), feed.get('complete') is not True or feed.get('unmapped', 0) > 0)
    record('NOAA', fresh(load('enso').get('collectedAt'), 24*60, now))
    itajai = load('itajai')
    for kind in ['rios', 'chuvas']:
        stations = itajai.get(kind) or []
        current = [s for s in stations if fresh(s.get('medido_em'), 60, now)]
        record('Itajaí ' + kind, fresh(itajai.get('collectedAt'), 90, now) and current, len(current) < len(stations))
    sources = load('blumenau').get('sources') or {}
    for name in ['rio', 'chuva', 'situacao', 'temperatura', 'abrigos', 'aviso', 'cotas', 'barragens']:
        source = sources.get(name) or {}
        valid = source.get('ok') is True and fresh(source.get('collectedAt'), 90, now)
        if name == 'rio':
            readings = (source.get('data') or {}).get('readings') or [{}]
            valid = valid and fresh(readings[-1].get('time'), 90, now) and isinstance(readings[-1].get('value'), (int, float))
        record('Blumenau ' + name, valid)
    return statuses


def load(name):
    try:
        data = json.loads((ROOT / 'clima/data' / (name + '.json')).read_text(encoding='utf8'))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


if __name__ == '__main__':
    statuses = check(load, datetime.now(timezone.utc))
    rows = ['## Última verificação das fontes', '', '| Fonte | Estado |', '|---|---|']
    for name, status in statuses.items():
        rows.append(f'| {name} | {status} |')
        if status != 'atual':
            level = 'warning' if status == 'parcial' else 'error'
            print(f'::{level}::{name} - {status}')
    print('\n'.join(rows))
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as stream:
            print('\n'.join(rows), file=stream)
    sys.exit(int(any(state.startswith('indisponível') for state in statuses.values())))
