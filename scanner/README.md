# Serviço antimalware do ChatP

Este serviço privado faz a verificação real de anexos usando ClamAV. Ele não substitui a Vercel nem o Supabase: é um serviço auxiliar de segurança que a aplicação chama após armazenar o arquivo.

## Implantação

O `render.yaml` descreve um serviço web no Render. Faça o deploy deste repositório apontando o diretório de contexto para a raiz, configure o Dockerfile `scanner/Dockerfile` e cadastre os segredos no painel do serviço.

Variáveis obrigatórias no scanner:
- `SUPABASE_URL`: URL do projeto Supabase de desenvolvimento.
- `SUPABASE_SECRET_KEY`: chave secreta do servidor; somente no ambiente do scanner.
- `SCANNER_API_TOKEN`: token aleatório compartilhado com a aplicação.
- `PORT`: porta de serviço.

Variáveis obrigatórias no Preview da Vercel:
- `ANTIVIRUS_SCAN_URL`: URL HTTPS do serviço scanner.
- `ANTIVIRUS_SCAN_TOKEN`: mesmo token configurado como `SCANNER_API_TOKEN`.

Nunca use prefixo `NEXT_PUBLIC_` nessas variáveis. Nunca comite os valores.

## Segurança

- Serviço não possui endpoint público de upload; aceita somente IDs de anexo já registrados no Supabase.
- `POST /scan` exige Bearer token e valida UUID.
- Arquivo é obtido do bucket privado com a chave server-only.
- Limite de leitura 10 MB, arquivo temporário com permissões restritas e remoção após o scan.
- Somente um resultado limpo grava `scan_status=clean`; malware gera `infected`; falha gera `error`.
- O bucket privado permite download a funcionários participantes somente para metadados com `scan_status=clean`.
- `GET /health` só responde healthy se o daemon ClamAV responder.
- O scanner usa assinatura ClamAV atualizada no boot; monitore atualização de definições, disponibilidade, consumo de memória e armazenamento do serviço.

## Fluxo ponta a ponta

1. Navegador envia o arquivo diretamente ao bucket privado.
2. A aplicação cria a mensagem e metadados com estado `pending`.
3. A aplicação chama `/api/attachments/:id/scan`.
4. A rota autenticada chama `POST /scan` no serviço privado.
5. ClamAV baixa o objeto privado e verifica o conteúdo.
6. O serviço altera `scan_status`; Realtime atualiza a conversa.
7. O Storage RLS autoriza download somente quando o estado for `clean`.

## Operação

O plano de hospedagem precisa manter o processo ativo, atualizar as bases de assinatura e suportar arquivos de 10 MB. Antes de produção, valide throughput, atualização de definições, timeout, reinicialização, arquivo EICAR de teste e recuperação de falhas. Não use arquivos reais/sensíveis durante testes exploratórios.
