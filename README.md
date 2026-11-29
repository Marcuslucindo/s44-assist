# S44 Assist

**Tecnologia que resolve.**  
Design • Tecnologia • Soluções Inteligentes

Repositório de identidade, comunicação e materiais da S44 Assist.

## Posicionamento

A S44 Assist conecta design, tecnologia e soluções inteligentes para tornar problemas do dia a dia mais simples de resolver. A comunicação deve transmitir clareza, competência, proximidade e foco em resultados práticos.

Este texto consolida uma proposta editorial a partir do briefing disponível. O nome, slogan, assinatura e famílias de cores foram definidos no pedido; o catálogo de serviços e os códigos cromáticos abaixo são propostas para validação.

## Identidade verbal

- **Nome:** S44 Assist.
- **Slogan:** Tecnologia que resolve.
- **Assinatura:** Design • Tecnologia • Soluções Inteligentes.
- **Tom:** direto, acessível, seguro e orientado à solução.
- **Exemplo:** “Sua ideia precisa sair do papel? A S44 Assist conecta design e tecnologia para resolver.”

## Serviços — proposta de organização

1. **Design e comunicação visual:** identidade visual, peças digitais e materiais de apresentação.
2. **Tecnologia e assistência:** suporte, configuração e orientação para ferramentas e recursos digitais.
3. **Soluções inteligentes:** automação de rotinas, integração de ferramentas e organização de processos.

Confirmar escopo, condições comerciais e capacidade de atendimento antes de divulgar esses serviços como oferta definitiva.

## Paleta principal

| Cor | HEX proposto | Aplicação |
| --- | --- | --- |
| Preto | `#0B0B0B` | Fundos e presença institucional |
| Grafite | `#252525` | Superfícies e apoio |
| Laranja | `#FF6A00` | Destaques e chamadas |
| Branco | `#FFFFFF` | Leitura e áreas de respiro |

Os valores são uma especificação inicial, não uma extração das imagens originais. Validar com a prancha assim que ela estiver disponível. Usar branco sobre preto/grafite para textos corridos; testar contraste em cada aplicação. Laranja deve funcionar como destaque, com atenção à legibilidade de textos pequenos.

## Variações cromáticas

- **Principal escura:** preto/grafite, texto branco e destaque laranja.
- **Principal clara:** branco, texto preto/grafite e destaque laranja.
- **Monocromática positiva:** preto sobre branco.
- **Monocromática negativa:** branco sobre preto/grafite.
- **Alternativa inspirada nas cores Ferrari:** vermelho `#D40000`, amarelo `#FFD400`, preto `#0B0B0B` e branco `#FFFFFF`. Estes códigos são aproximações propostas, não especificações oficiais Ferrari. A alternativa deve manter o desenho original da S44 Assist, sem símbolos, emblemas ou associação institucional com a Ferrari. Não substitui a paleta principal.

## Estrutura

```text
branding/                 Diretrizes e histórico de decisões
logos/originais/          Arquivos mestres do desenho aprovado (pendentes)
logos/exportados/         Versões para aplicação (pendentes)
paletas/                  Cores em JSON, CSS e referência visual SVG
social-media/             Orientações para posts, stories e avatares
documentos/               Inventário, origem, pendências e manutenção
assets/pranchas/          Prancha de identidade original (pendente)
assets/variantes/         Pranchas de variantes originais (pendentes)
assets/referencias/       Referências e contexto de criação
```

## Material disponível e pendências

A leitura da conversa **Studio44** não retornou anexos, imagens ou links de download. Portanto, nenhuma prancha, logo ou variante original foi incluída nem recriada como se fosse original. Os SVGs em `paletas/` são apenas amostras de cores produzidas nesta organização.

Consultar [inventário](documentos/inventario.md) e [proveniência](documentos/proveniencia.md). Quando os arquivos forem recuperados, preservar os originais, registrar nome e origem no inventário e gerar exportações separadamente. O histórico recuperado pede o uso do desenho original e rejeita uma versão com aparência de oficina de carro.

## Uso e versionamento

- Nomes em minúsculas, sem espaços ou acentos: `s44-assist-logo-principal-fundo-escuro-v01.png`.
- Manter arquivos editáveis em `logos/originais/`; exportações em `logos/exportados/`.
- Não sobrescrever originais para criar variações.
- Para redes sociais, manter editáveis e exportações identificados por campanha e formato.
- Revisar alterações de identidade antes de promover uma proposta a versão aprovada.
- Usar commits descritivos, como `branding: adiciona prancha original`.
- Para arquivos grandes ou binários atualizados com frequência, avaliar Git LFS antes da inclusão.

## Direitos e publicação

Este repositório não concede licença de reutilização da marca ou dos materiais. Confirmar titularidade e permissões dos arquivos recebidos. Nenhuma licença de código aberto foi atribuída automaticamente.

## Próximos passos

- [ ] Recuperar a prancha original, logo aprovado e variantes cromáticas.
- [ ] Conferir os códigos de cores com os arquivos originais.
- [ ] Validar posicionamento e catálogo de serviços.
- [ ] Documentar tipografia, área de proteção e tamanho mínimo com base no logo real.
- [ ] Produzir exportações e aplicações de social media a partir do desenho aprovado.

## Business Suite

MVP comercial em React e Cloudflare Workers/D1. Consulte [execução, arquitetura e publicação](business-suite/README.md).
