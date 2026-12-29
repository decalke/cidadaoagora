# Cidadão Agora 2.0

## Operação

- A página inicial consulta a lista local de municípios e faz a associação dos avisos por código IBGE. Não usa GPS. A previsão é consultada na página de clima e valida nome e UF. Locais sem confirmação exigem seleção manual. A base atual é a lista de 5.570 códigos presente em clima/data/municipios.json.
- A escolha sem persistência vale na aba. A opção de lembrar e o perfil local ficam neste navegador. O botão de esquecer também remove a cidade do perfil local. Os dados de conta usam o fluxo separado descrito em CONTA_CONFIGURACAO.md.
- Para integrar mais municípios, revisar os links oficiais e cadastrar seus códigos em assets/portal/local.js. As cidades com estações próprias também precisam de tratamento de validade e testes da estrutura dos dados. A seleção inicial no diálogo está em assets/portal/hoje.js.
- O arquivo minha-conta/regional.json aceita links editoriais HTTPS com localidade e período. Se o item tiver municípios, a lista é restritiva mesmo quando houver UF. A publicidade regional permanece desligada. Não publicar anúncios como notícias.
- A verificação em scripts/monitor_fontes.py gera um resumo nas execuções do GitHub Actions. Um documento indisponível no INMET gera aviso parcial. Uma coleta vencida ou ausente gera erro. Não há envio independente de mensagens. A verificação depende da execução do fluxo. Em falha do agendador, a interface continua aplicando a validade pelo relógio do aparelho.
- Verificar a execução periódica de Blumenau no computador configurado. O agendamento de nuvem tenta a coleta separadamente. Manter erros explícitos e consultar a Defesa Civil quando a fonte não responder.
- O worker sw.js guarda só páginas públicas e arquivos estáticos da lista de permissões, após ativação. Ao mudar as versões de qualquer arquivo offline, revisar os caminhos e incrementar a versão do cache. Para desativar, publicar atualização do worker que remova os caches com prefixo ca-public-tools e cancele seu registro.
- Os lembretes opcionais da agenda são locais, com a página inicial aberta. Não existe envio remoto. Testar no dispositivo com um compromisso de hoje e permissão de notificações. A notificação não deve revelar conteúdo da agenda.

## Verificação antes de publicar

Executar na raiz do projeto.

1. python -X utf8 scripts/auditar_portal.py
2. python -X utf8 -m unittest discover -s scripts -p "test*.py"
3. node scripts/test_portal.cjs e os outros testes test*.cjs
4. node scripts/test_portal_browser.mjs com Chrome local ou CHROME_PATH definido. Usa porta local 8813, dados sintéticos e desliga o servidor de teste para conferir a navegação offline.
5. python -X utf8 scripts/monitor_fontes.py
6. npx wrangler pages functions build functions --outdir=scratch/build
7. Confirmar o deploy da revisão e repetir pelo domínio público. Verificar se a API continua fechada até a configuração final.

## Antes de ampliar

Fazer testes com cinco moradores por piloto e registrar dificuldades sem capturar o conteúdo de formulários. Repetir a tarefa após correção. Medir a estabilidade das fontes durante 14 dias. Validar o acesso com duas contas separadas em ambiente de teste antes da abertura. O backup anterior ao lançamento está na branch local backup/antes-portal2-2912.
