# Serviço antimalware do ChatP

Este serviço auxiliar executa verificação antimalware de arquivos PDF e JPEG com ClamAV. A aplicação continua hospedada na Vercel e usa Supabase Auth/Storage/Postgres; o scanner é o único componente separado.

**Formatos aceitos:** PDF (`.pdf`) e JPEG (`.jpg` ou `.jpeg`), sempre até 10 MB. Outros tipos de arquivo são recusados pelo seletor, pelo Storage, pela RPC e pelo scanner. O scanner também confere a assinatura binária básica antes de liberar o resultado como limpo.

## Implantação no Render

O arquivo `render.yaml` já define o serviço `chatp-antivirus` na região Ohio, próximo ao projeto Supabase `us-east-2`. Ele usa o plano `1c-2g` (1 vCPU / 2 GB), necessário para manter o daemon ClamAV, banco de assinaturas e processo Node no mesmo container. **Esse é um plano pago do Render.** Não faça o Sync/Deploy do Blueprint antes de aprovar esse custo.

1. No Render, crie um Blueprint apontando para o repositório `otaviosferreira/chatp` e para a branch `feat/etapa-4-comunicacao`.
2. Faça Sync do `render.yaml`. O contexto Docker é `./scanner`; o Dockerfile é `./scanner/Dockerfile`.
3. Configure `SUPABASE_SECRET_KEY` com a chave secreta do projeto Supabase de desenvolvimento. Ela fica somente no Render e não deve ser publicada no chat, em logs ou no Git.
4. O Render gera `SCANNER_API_TOKEN`. Copie esse valor no painel do Render para o secret da Vercel; não gere outro token diferente.
5. Depois de o serviço ficar saudável, confira `https://<servico>.onrender.com/health`. A resposta deve informar `status: ok`, engine ClamAV e data de atualização das definições.

## Variáveis da Vercel — somente Preview da branch de integração

| Nome | Valor |
|---|---|
| `ANTIVIRUS_SCAN_URL` | URL base HTTPS do serviço, sem sufixo `/scan` |
| `ANTIVIRUS_SCAN_TOKEN` | O mesmo valor gerado em `SCANNER_API_TOKEN` no Render |

O filtro atual das variáveis Preview da Vercel mostrou que essas duas variáveis ainda não estão cadastradas. O deploy do scanner, a cópia do token e a configuração das duas variáveis são necessários antes do fluxo ficar operacional. Não coloque nenhuma delas com prefixo `NEXT_PUBLIC_`.

## Controles implementados

- Serviço aceita somente `POST /scan` autenticado por Bearer token; não recebe uploads arbitrários.
- UUID e metadados são consultados no projeto Supabase de desenvolvimento; apenas o bucket `chat-attachments`, pares extensão/MIME de PDF e JPEG e caminhos por conversa/remetente são aceitos.
- Arquivo é baixado de Storage privado por chave server-only; tamanho confere com o metadado (máximo 10 MB) e a assinatura binária precisa ser compatível com PDF ou JPEG.
- Arquivo temporário usa permissões `0600`, nome higienizado e é removido ao fim da operação.
- ClamAV roda como usuário sem privilégios; o socket local é acessível apenas ao grupo do daemon.
- Atualização inicial de assinaturas é obrigatória; refresh ocorre a cada 6 horas e o serviço recusa health/scan se o banco diário estiver ausente ou se a última consulta `freshclam` concluída com sucesso tiver mais de 48 horas. A checagem não depende do mtime do banco quando nenhuma assinatura nova foi publicada.
- Arquivos que ultrapassam limites de varredura e documentos criptografados são bloqueados por `AlertExceedsMax` / alertas de arquivo cifrado.
- Falhas do daemon, assinatura, leitura ou atualização deixam o anexo em estado `error`; o Storage só permite download quando `scan_status = 'clean'`.
- Atualização do banco pelo papel de serviço é limitada às colunas `scan_status`, `scanned_at` e `scan_engine`.

## Fluxo

1. Navegador envia o documento diretamente para o bucket privado.
2. Metadados e mensagem são registrados com `scan_status = 'pending'`.
3. Chat chama `POST /api/attachments/:id/scan`, com sessão autenticada de funcionário ativo e participante da conversa.
4. A rota da Vercel chama `POST /scan` no Render com o token compartilhado.
5. ClamAV lê e verifica o arquivo; o resultado atualiza somente os campos de scan.
6. Supabase Realtime comunica o estado à conversa.
7. Download permanece bloqueado até o estado `clean`.

## Teste de verificação

Dentro do container já implantado, execute:

```sh
./test-eicar.sh
```

O script cria temporariamente a assinatura EICAR (teste inofensivo de antivírus) e espera que o ClamAV a detecte; o arquivo temporário é removido. Esse teste deve ocorrer antes de aceitar o serviço, e o fluxo real precisa ser testado por duas contas no Preview.

## Operação

Monitore saúde do daemon, idade das assinaturas, reinicializações, memória, armazenamento temporário, latência e falhas de varredura. O plano de hospedagem deve permanecer ativo; não reduzir para Free/starter sem medir memória e sem validar que o serviço não entra em suspensão ou fica sem recursos. Nenhum documento corporativo sensível deve ser usado até os testes ponta a ponta e a aprovação de SQA.
