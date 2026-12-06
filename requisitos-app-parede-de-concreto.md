# Documento de requisitos – App Parede de Concreto

Versão 1.0 – levantamento concluído (Blocos 1 a 13). Atualizado em 05/12/2026.
Princípio: o app é entregue funcional e "vazio". Projetos e dados de cada obra são cadastrados depois pelos administradores.

---

## Bloco 1 – Visão geral e tecnologia ✅

### 1.1 Usuários
| Perfil | Quantidade | Acesso |
|---|---|---|
| Administrador | 2 | Sim |
| Engenheiro | 1 por obra | Sim |
| Estagiário | 1 por obra | Sim |
| Analista de formas metálicas | 2 | Sim |
| Serralheria (terceirizada, única para todas as obras) | – | Não. Só recebe e responde mensagens pelo WhatsApp |

### 1.2 Plataforma
- Celular e tablet no canteiro, computador no escritório.
- iPhone (maioria dos funcionários) e tablets Android nas obras, além do navegador do computador.
- Formato: app web instalável (PWA), no mesmo padrão do HCS. Tema escuro com preto, cinza e laranja.

### 1.3 Conexão
- Funciona online e offline (sinal fraco dentro dos blocos).
- Sincronização automática em segundo plano quando houver sinal.
- Fotos ficam salvas no aparelho e sobem quando houver sinal.
- Conflito: vale a última alteração, com histórico de quem alterou e quando.

### 1.4 Operação atual
- Formas próprias: 4 jogos + 5º em negociação.
- Cronograma de formas (até o fim de 2028):

| Jogo | Sequência de obras |
|---|---|
| 1 | Domus 2 → Domus 1 Etapa 2 |
| 2 | Santa Chiara → Morada Sollare |
| 3 | Domus 1 Etapa 1 → Lumen → Elvira Zagonel |
| 4 | Bella Vista → Djalma Dutra |
| 5 (a confirmar) | Essenza |

- A tela principal de planejamento deve reproduzir esse cronograma por jogo, com ligação entre obras e o deslocamento em vermelho quando um atraso empurrar a obra seguinte.

### 1.5 Sistemas da empresa
- Microsoft 365, ERP Mega, Prevision (planejamento) e HCS (sistema próprio, programador interno).
- O app será desenvolvido de forma independente. Depois da aprovação da diretoria, será integrado ao HCS.
- Diretrizes para a integração: usar os **mesmos códigos de empreendimento do HCS** (ex.: 107 Santa Chiara, 128-1 Portal Domus 1, 129 Portal Lumen, 136 Elvira Zagonel, 137 Morada Sollare, 135 Bella Vista, 131 Morada Essenza, 133 Djalma Dutra) e manter os dados acessíveis por API.
- Módulos do HCS que podem ser reaproveitados na integração: cadastro de empreendimentos, avisos de clima, central de alertas (Vigia), Controle Tecnológico, HCS-PLS (modelo de checklist), Empreiteiros & Segurança (funcionários dos empreiteiros), Almox. Central.
- **Pendente:** definir se o app troca dados com o Mega e com o Prevision.

### 1.6 Hospedagem
- Nuvem própria do app. Piloto no plano gratuito (ex.: Supabase Free + Vercel Hobby).
- **Decisão pendente (app pronto):** plano pago. Referência: Supabase Pro (US$ 25) + Vercel Pro (US$ 20) ≈ US$ 45/mês. No plano gratuito, o banco pausa após 1 semana sem uso.
- **Pendente:** quem cria e é dono das contas (recomendado: em nome da empresa).

### 1.7 Prazo e piloto
- Prazo: o mais rápido possível. Meta sugerida: primeira versão (cadastro, registro diário e tendência) no início de janeiro/2027.
- Obra-piloto: **Santa Chiara (107)**, com forma já em execução. Sugestão: registrar as concretagens numa planilha até o app ficar pronto, para importar depois.

### 1.8 Login e usuários
- Login com o **e-mail corporativo Microsoft 365**.
- Novos usuários são cadastrados **apenas pelos administradores**.
- **Pendente técnico:** o login Microsoft exige registrar o app no Microsoft Entra ID (Azure AD) da empresa. Isso depende de quem administra o Microsoft 365.

### 1.9 Fluxo de manutenção de formas (serralheria)
Configuração: na conta de cada administrador há a opção "Responsável pela aprovação de manutenção". Só o administrador marcado recebe os pedidos de aprovação.

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Qualquer usuário | Abre a solicitação: obra, peça e **foto obrigatória** |
| 2 | App → administrador responsável | WhatsApp com foto e opções **Autorizar / Não autorizar** |
| 2a | Sem resposta | **1 lembrete no dia seguinte**. Depois, fica parada até a aprovação (sem repassar). Quem solicitou vê "Aguardando aprovação há X dias" |
| 2b | Não autorizada | **Motivo obrigatório**. Avisa analistas + engenheiro e estagiário da obra |
| 3 | App → serralheria (se autorizada) | Mensagem com obra, endereço, peça e foto, pedindo o agendamento do frete de retirada |
| 4 | Serralheria | Informa dia e horário da retirada |
| 5 | App → administrador responsável + analistas | Aviso da data e do horário propostos |
| 6 | Administrador **ou** analista | Confirma no app |
| 7 | App → serralheria | Mensagem de confirmação do frete. Aviso informativo ao engenheiro e ao estagiário da obra (sugestão aceita por padrão) |
| 7b | App → serralheria | Após o horário da retirada: "A peça foi retirada? Informe a data e a hora previstas para entrega" |
| 8 | App → serralheria | Na data e hora de entrega: "A peça está pronta e será entregue?" |
| 9a | Serralheria confirma | Avisa quem solicitou + analistas + administrador responsável |
| 9b | Serralheria não confirma | Pede nova data e avisa analistas e administrador. Na nova data, repete o passo 8 |

- O app registra quantas vezes cada entrega foi remarcada (prazo real da serralheria).
- **Compra de itens:** fora do app, feita no ERP Mega. O fluxo acima vale só para manutenção.
- **Decisão pendente:** botões no WhatsApp exigem a API oficial do WhatsApp Business (Meta), com número exclusivo, modelos aprovados e cobrança por mensagem. No piloto: mensagem com **link para a tela de aprovação no app**.

---

## Bloco 2 – Usuários e permissões ✅

### 2.1 Matriz de permissões
| Ação | Admin | Analista de formas | Engenheiro | Estagiário |
|---|---|---|---|---|
| Cadastrar usuários e obras | ✅ | ❌ | ❌ | ❌ |
| Cadastrar jogos de forma, módulos e tipos de ciclo | ✅ | ❌ | ❌ | ❌ |
| Alterar plano de concretagem (sequência e ciclos) | ✅ | ❌ | ❌ | ❌ |
| Anexar projetos | ✅ | ✅ | ✅ (só da sua obra) | ✅ (só da sua obra) |
| Registrar concretagem e equipe por etapa | ✅ | ✅ | ✅ | ✅ |
| Preencher checklist | ✅ | ✅ | ✅ | ✅ |
| Liberar concretagem (aprovar checklist) | ✅ | ✅ | ✅ | ✅ |
| Abrir solicitação de manutenção | ✅ | ✅ | ✅ | ✅ |
| Aprovar manutenção | ✅ (o responsável) | ❌ | ❌ | ❌ |
| Confirmar frete da serralheria | ✅ | ✅ | ❌ | ❌ |
| Ver todas as obras | ✅ | ✅ | ❌ (só a sua) | ❌ (só a sua) |
| Ver indicadores e curva de aprendizagem | ✅ | ✅ | ✅ (só da sua obra) | ✅ (só da sua obra) |

- O app registra quem aprovou cada checklist, com data e hora.

### 2.2 Administrador responsável pela manutenção
- **Um único administrador** responsável pela aprovação de todos os jogos.
- Nas configurações, um administrador pode trocar o responsável (ex.: férias).

---

## Bloco 3 – Cadastro da obra ✅

### 3.1 Estrutura
**Obra → Bloco → Pavimento → Ciclo (concretagem) → Elementos** (apartamentos, escada, corredor, hall/elevador).
- Cada bloco tem o seu padrão de ciclos por pavimento. A mesma obra pode ter blocos com padrões diferentes.
- Concretagens de **platibanda configuráveis por obra e por bloco**.
- Numeração: térreo = 101…, 2º pavimento = 201…, até o 10º pavimento = 1001…. Nos ciclos, troca só o primeiro dígito em cada pavimento.

### 3.2 Exemplo: Santa Chiara (107)
- 3 blocos, 10 pavimentos cada (incluindo térreo) + platibanda (nº de concretagens pendente de validação).
- Todos os blocos têm escada e elevador.

**Blocos A e C – 8 aptos por pavimento (101 a 108)**
| Ciclo | Apartamentos | Elementos extras |
|---|---|---|
| 1 | 101 / 102 | Corredor + hall/elevador |
| 2 | 103 / 104 | Escada |
| 3 | 105 / 106 | – |
| 4 | 107 / 108 | Corredor |

**Bloco B – 10 aptos por pavimento (101 a 110)**
| Ciclo | Apartamentos | Elementos extras |
|---|---|---|
| 1 | 101 / 102 | Corredor + hall/elevador |
| 2 | 103 / 104 | Escada |
| 3 | 105 / 106 / 107 | – |
| 4 | 108 / 109 / 110 | Corredor |

- Total: 120 concretagens + platibandas.
- Os ciclos de 3 aptos só existem no Bloco B. O módulo do 3º apartamento fica parado nos Blocos A e C, e o app deve mostrar quando ele pode ser liberado para outra obra.

### 3.3 Campos do cadastro da obra
Código HCS · nome · endereço completo · cidade · engenheiro e estagiário · data de início da obra · início e fim previstos das paredes · jogo de forma alocado · obra anterior e próxima do jogo · empreiteiro de parede de concreto · blocos, pavimentos e ciclos · concretagens de platibanda por bloco.

### 3.4 Calendário e ritmo de planejamento
| Regra | Definição |
|---|---|
| Dias úteis | Segunda a sexta, sem controle de horário |
| Ritmo planejado | **4 ciclos por semana** |
| Semana com 1 feriado | Continua com 4 ciclos (compensa no sábado, se possível) |
| Semana com 2 ou mais feriados | 3 ciclos (padrão adotado) |
| Sábado | Nunca planejado. Concretagem no sábado conta como realizada e adianta o cronograma |
| Feriados | Nunca planejados: nacionais, estaduais e municipais, incluindo o aniversário da cidade da obra (a concreteira não abre). Concretagem em feriado conta como realizada |
| Recesso de fim de ano | **20/12 a 10/01, todas as obras.** Sem ciclos planejados. Concretagens no período contam como bônus |
| Atualização | A cada concretagem registrada, o app recalcula o cronograma |

- Sugestão para o Bloco 7: mostrar a data de término pelo plano (4 ciclos/semana) e pela tendência no ritmo real.

---

## Bloco 4 – Formas e módulos ✅

### 4.1 Composição
- Módulos de cada jogo: **Apto 1 · Apto 2 · Apto 3 · Escada · Corredor · Hall/Elevador**.
- Material: alumínio. Fornecedor: **SH** (todos os jogos).
- Apartamentos iguais em todos os projetos: um módulo de apartamento pode passar de um jogo para outro.
- Hall/Elevador muda de tamanho conforme o projeto. O app alerta quando a obra nova tiver hall ou elevador diferentes do módulo disponível.

### 4.2 Controle de peças
- Controle **por tipo de peça (código e dimensões) e quantidade** em cada local. O app calcula o m² de cada peça.
- m² somado por módulo, jogo e obra (base para prever insumos no Bloco 12).
- Inventário da obra gerado a partir do **projeto de modulação** importado para a obra.
- Aba **"Peças da construtora"** (só administradores): todas as peças da empresa, com cadastro de novas, jogo, módulo e local (obra ou **Almoxarifado Central**).
- O administrador pode mudar o local de qualquer peça (ex.: troca por peça do almoxarifado). O app guarda o histórico de movimentações.

### 4.3 Arquivos da SH
- Projeto de modulação em **DWG**, anexado por obra. A contagem automática só funciona se cada peça for um bloco do AutoCAD com nome ou código.
- **Romaneio em PDF** a cada compra: o app lê o PDF, monta a planilha de entrada de peças e o administrador confere antes de gravar.
- **Pendente:** receber 1 DWG e 1 romaneio de exemplo para testar a leitura e verificar se há quadro de peças no desenho.

### 4.4 Perdas e orçamentos de manutenção
- Peça perdida ou danificada durante a obra: **só baixa** no inventário, com motivo e foto.
- **Manutenção de desmobilização** (entre uma obra e outra): anexa o orçamento da serralheria. As peças repostas ficam registradas como **perdidas naquela obra**, e o jogo volta completo ao inventário.
- Aba **"Orçamentos de manutenção"** em cada obra: anexos de orçamentos (pontuais e de desmobilização), com o **valor total de manutenção da obra** no topo, atualizado a cada anexo.
- Padrões adotados: anexam administradores e analistas. O app tenta ler o valor total no PDF e quem anexa confirma. Cada orçamento pode ser ligado a uma solicitação de manutenção ou à desmobilização.
- Indicadores derivados: peças perdidas, m² perdido e custo de manutenção por obra e por empreiteiro.

### 4.5 Intervalos entre obras (para o cronograma)
| Situação | Intervalo |
|---|---|
| Direto de uma obra para outra, mesmo empreiteiro | 1 semana entre o último ciclo e o 1º ciclo da próxima |
| Direto de uma obra para outra, troca de empreiteiro | 2 semanas |
| Transporte de fim de obra (obra → serralheria e serralheria → obra) | 1 semana cada |
| Serviços na serralheria (opcionais): manutenção, limpeza, pré-montagem | Padrão de 4 semanas cada, **editável em semanas**. Feitos em sequência (os prazos se somam) |
| Chegada da serralheria até o 1º ciclo, **com pré-montagem** | 4 dias úteis |
| Chegada da serralheria até o 1º ciclo, **sem pré-montagem** | 1 semana |

- No cronograma, entre duas obras, o administrador escolhe os serviços: nenhum, ou qualquer combinação dos três.

### 4.6 Tipologia
- Cada **jogo de forma** registra a tipologia que atende (ex.: Tipologia 01). Cada **obra** registra a sua tipologia.
- Módulos só passam diretamente entre jogos e obras **da mesma tipologia**.
- Forma indo para obra de outra tipologia: o app sinaliza **"Necessita adaptação"** e **pergunta ao administrador** como será feita:
  - **Na serralheria:** inclui ida (1 sem.) + manutenção + volta (1 sem.). A adaptação é feita dentro do prazo da manutenção, sem tempo extra.
  - **Com peças novas** enviadas junto com a forma: sem prazo extra (segue a regra de obra para obra).

---

## Bloco 5 – Ciclos e etapas ✅

### 5.1 Plano de ataque (configurado no início de cada obra)
- Modo de execução: **pavimento completo** ou **meia torre (fases)**.
- Ordem dos blocos livre. Em cada fase, o administrador escolhe quais ciclos cadastrados entram.
- Dentro do pavimento, os ciclos seguem a ordem cadastrada.
- **Descida da forma entre fases** (outra metade ou outro bloco): 1 dia útil.

**Santa Chiara:** B fase 1 (B1, B2) → B fase 2 (B3, B4) → A fase 1 (A1, A2) → A fase 2 (A3, A4) → C fase 1 (C1, C2) → C fase 2 (C3, C4). Cada fase sobe do térreo ao 10º (20 concretagens). O módulo do Apto 3 só é usado na fase 2 do Bloco B e fica livre depois dela.

### 5.2 Platibanda
- Nº de concretagens de platibanda **por bloco**, configurado pelo administrador.
- Executada **no mesmo dia** de outra concretagem, sem ocupar dia próprio (fica vinculada ao ciclo do dia para volume e quantitativo).
- Pavimento completo: começa junto com a 2ª concretagem do último pavimento e segue com as concretagens seguintes.
- Meia torre: metade em cada fase. Começa junto com a 2ª concretagem do 10º pavimento da fase e segue com as primeiras concretagens da fase seguinte.
- Nº ímpar: a parte maior fica com a fase que tem mais apartamentos. Com o mesmo nº de aptos, a parte maior vai para a fase 1 (escada e hall).
- Última fase da obra: as platibandas restantes ocupam **dias próprios** (dentro dos 4 ciclos/semana) até terminar.

### 5.3 Etapas do ciclo (28)
| # | Grupo | Etapa | Frequência |
|---|---|---|---|
| 1 | Segurança | Remanejamento da linha de vida e conferência de guarda-corpos | Ciclo |
| 2 | Desforma | Desforma das paredes | Ciclo |
| 3 | Desforma | Desforma da laje (mantendo escoramento remanescente) | Ciclo |
| 4 | Base | Marcação das paredes e separadores no piso | Ciclo |
| 5 | Armação | Telas, reforços de vãos e espaçadores | Ciclo |
| 6 | Instalações | Elétrica nas paredes | Ciclo |
| 7 | Instalações | Hidráulica, gás e gabaritos de shaft | Ciclo |
| 8 | Instalações | Contramarcos e gabaritos de vãos | Ciclo |
| 9 | Forma | Montagem da forma interna | Ciclo |
| 10 | Forma | Fechamento da forma externa | Ciclo |
| 11 | Forma | Travamento, prumo e alinhamento | Ciclo |
| 12 | Laje | Forma da laje e escoramento | Ciclo |
| 13 | Laje | Armação positiva | Ciclo |
| 14 | Laje | Instalações na laje | Ciclo |
| 15 | Laje | Armação negativa e reforços | Ciclo |
| 16 | Escada | Forma, armação e concretagem da escada | Ciclos com escada |
| 17 | Liberação | Checklist de liberação | Ciclo |
| 18 | Concreto | Recebimento do concreto | Ciclo |
| 19 | Concreto | Lançamento, adensamento e acabamento da laje | Ciclo |
| 20 | Concreto | Cura | Ciclo |
| 21 | Pós-desforma | Reparos e tratamento de falhas | Ciclo |
| 22 | Segurança | Subida da plataforma de trabalho externa | Pavimento |
| 23 | Segurança | Montagem e subida de andaime | Conforme a obra |
| 24 | Segurança | Bandeja de proteção | Conforme a NR-18 |
| 25 | Segurança | Proteção de periferia, vão do elevador e aberturas | Pavimento |
| 26 | Forma | Transporte vertical do jogo | Pavimento |
| 27 | Laje | Retirada do escoramento remanescente | Após o prazo |
| 28 | Forma | Descida da forma e remontagem da plataforma no térreo | Fase |

Fontes: monografia Arêas (UFRJ), TCC Cambraia, Gilson, Lucas, 253, materiais SH e NR-18.

### 5.4 Empreiteiros por obra
- Empreiteiro de parede de concreto: executa todas as etapas por padrão (inclui armação e segurança).
- Empreiteiro de **elétrica** e de **hidráulica**: opcionais na configuração da obra. Quando preenchidos, assumem as etapas de instalações.

### 5.5 Checklist diário (escopo)
Só: **hidráulica, elétrica e montagem de formas** (medidas, nível da laje, armação das paredes, armação da laje e acessórios). Detalhes no Bloco 8.

### 5.6 Registro diário de equipe (5 grupos)
| Grupo | Etapas |
|---|---|
| Montagem | 2, 3, 4, 9, 10, 11, 12, forma da escada (16), 26, 27, 28 |
| Armação | 5, 13, 15, armação da escada (16) |
| Elétrica | 6 e parte elétrica da 14 |
| Hidráulica | 7, 8 e parte hidráulica da 14 |
| Andaime | 1, 22, 23, 24, 25 |

- Por grupo e por dia: nº de oficiais, nº de ajudantes, nomes e empreiteiro.
- Concretagem e reparos pós-desforma **não** têm registro de equipe.

---

## Bloco 6 – Registro diário e equipe ✅

### 6.1 Registro de concretagem
| Campo | Regra |
|---|---|
| Data | Hoje, editável |
| Ciclo concretado | O app sugere o próximo ciclo do plano. O usuário confirma ou troca |
| Platibanda junto? | Aviso quando houver platibanda prevista para o dia |
| Volume de concreto (m³) | Previsto x realizado |
| Horário de início e fim | |
| Houve vazamento? | Sim/Não. Se Sim: **volume aproximado (m³)**, para justificar o excedente de concreto |
| Nível laser no nivelamento? | Sim/Não |
| Fotos | Opcional |
| Observações | Texto livre |

- Ciclo previsto e **não concretado** num dia útil: motivo obrigatório (chuva, concreto não chegou, checklist reprovado, falta de equipe, problema na forma, outro).
- Indicadores: concreto previsto x realizado x perda por vazamento; % de concretagens com vazamento; uso do nível laser.

### 6.2 Chamada de equipe
- Lista fixa de funcionários de cada empreiteiro na obra (nome e função: oficial ou ajudante).
- Chamada diária por grupo (Montagem, Armação, Elétrica, Hidráulica, Andaime). O app conta oficiais e ajudantes.
- Funcionário novo adicionado na hora. A lista pode ser editada por todos os perfis com acesso à obra (padrão adotado).

### 6.3 Lembrete diário
- Às **17h** dos dias úteis, se faltar o registro de concretagem (ou o motivo de não concretagem) ou a chamada de equipe.
- Recebem: estagiário e engenheiro da obra. Canal: **notificação no app + WhatsApp**.

### 6.4 Correções
- Registros podem ser lançados ou corrigidos por **até 30 dias**. Depois, só administrador.
- Histórico de quem alterou, quando e o valor anterior.

---

## Bloco 7 – Planejamento e tendência ✅

### 7.1 Datas de término
| Indicador | Cálculo |
|---|---|
| Término pelo plano | Concretagens feitas + restantes a 4 ciclos/semana (calendário, feriados, recesso, descidas, platibandas) |
| Término pela tendência | Concretagens feitas + restantes no **ritmo real médio desde o início da obra** |
| Desvio | Diferença em dias, em verde, amarelo ou vermelho |

- O cronograma geral por jogo usa a data pelo plano para posicionar as próximas obras e mostra a tendência como alerta.
- Opção futura: calcular a tendência sem o período de curva de aprendizagem (depois do Bloco 10).

### 7.2 Ajustes manuais
- O administrador insere ou altera a **data de início de qualquer obra não iniciada** (diretoria adianta ou adia).
- Conflito de forma (jogo ainda não livre na data): só **sinaliza em vermelho**, com os dias de diferença.

### 7.3 Página "Sugestão" (otimizador, só consulta)
- Monta o planejamento mais otimizado dos jogos, usando a tendência real das obras em andamento.
- **Objetivo:** maior número de apartamentos concretados no ano.
- **Restrições:** datas de início de obra; forma só começa **3 meses** depois do início da obra; intervalos entre obras do Bloco 4; tipologia.
- Pode sugerir adaptações de tipologia. Considera a adaptação **na serralheria** (conservadora) e mostra o ganho se for feita com peças novas.
- Mostra o cronograma atual e o sugerido lado a lado, com as diferenças destacadas. Não altera nada sozinho.

### 7.4 Alerta de desvio
- Quando o término pela tendência passar **1 semana** do término pelo plano (padrão adotado: novo alerta a cada semana a mais de desvio).
- Recebem: **administradores e analistas**. Canal: **notificação no app**.

---

## Bloco 8 – Checklist ✅

### 8.1 Itens do checklist diário (um por ciclo)
| Seção | Itens |
|---|---|
| Medidas (forma) | Esquadro dos ambientes · prumo das paredes · alinhamento · dimensões dos vãos · espessura das paredes |
| Nível da laje | Nível das formas de laje · escoramento posicionado e travado |
| Armação das paredes | Telas conforme projeto · reforços de vãos · espaçadores · emendas e arranques |
| Armação da laje | Malha positiva · malha negativa · reforços · espaçadores |
| Acessórios | Pinos e cunhas · ancoragens/gravatas · aprumadores · alinhadores · tensores de vãos · tapas · vedação de frestas e juntas |
| Elétrica | Caixas nas posições do projeto · caixas vedadas · eletrodutos fixados · passagens na laje |
| Hidráulica | Passagens e gabaritos de shaft · tubulações fixadas e tampadas · gás |

- Respostas: **Conforme / Não conforme / Não se aplica**. Não conforme exige foto e observação.
- Registra quem preencheu e quem aprovou, com data e hora.

### 8.2 Regras
- **Sem trava:** a concretagem pode ser registrada mesmo sem checklist ou com itens Não conformes.
- Indicadores: % de concretagens com checklist preenchido e itens com mais Não conformes, por obra e por empreiteiro.
- **Sem conferência de peças por ciclo** gerada pelo projeto de modulação. O checklist diário é suficiente.

---

## Bloco 9 – Manutenção e serralheria (complementos) ✅
- **Sem registro de patologias** no app. Isso fica com as fichas de verificação de serviço do **HCS-Qualidade**.
- Possibilidade na integração: ligar cada ciclo concretado à ficha de verificação do HCS.

---

## Bloco 10 – Empreiteiros e curva de aprendizagem ✅

### 10.1 Curva de aprendizagem
| Situação | Semana 1 | Semana 2 | Semana 3 em diante |
|---|---|---|---|
| Empreiteiro novo (ou equipe nova) | 2 ciclos | 3 ciclos | 4 ciclos |
| Mesmo empreiteiro vindo de outra obra | 3 ciclos | 4 ciclos | 4 ciclos |

- **Fim da curva:** 4 ciclos ou mais em 2 semanas seguidas.
- Medidos: duração da curva (semanas) e perda (ciclos a menos que 4/semana).
- **Equipe nova:** mais de 20% de funcionários novos no grupo Montagem em relação à obra anterior do mesmo empreiteiro → curva de empreiteiro novo.
- No plano, usa a curva de transição. Se a chamada da 1ª semana mostrar mais de 20% de novos, o app recalcula.
- Com histórico, o app passa a usar a **curva real medida de cada empreiteiro** no lugar dos valores iniciais.

### 10.2 Página de Empreiteiros
- Cadastro mínimo: **nome e telefone**. Opcionais: razão social, CNPJ, e-mail, tipo de serviço (parede de concreto, elétrica, hidráulica), funcionários.
- **Ranking:** ciclos/semana médio, curva de aprendizagem, vazamentos, peças perdidas, custo de manutenção.
- **Orçamentos recebidos:** anexados no cadastro, ligados à obra. Análise e negociação fora do app. O administrador informa o **valor total do contrato** e o app calcula **R$/m³** (volume previsto da obra) e **R$/apartamento**, mostrando a evolução entre obras em %.

### 10.3 Solicitar orçamento (WhatsApp)
- O administrador escolhe uma obra e um ou mais empreiteiros.
- Mensagem com: **início programado das paredes**, localização, nº total de ciclos, nº total de apartamentos, composição de cada ciclo, modo de execução (pavimento completo ou meia torre) e **link de download seguro** com os projetos da obra (sem login, com prazo de expiração).

---

## Bloco 11 – Projetos e verificação NBR ✅

### 11.1 Pastas de projetos por obra
Arquitetura · Estrutural · **Formas (Modulação · Sistema de Segurança)** · Elétrica · Hidráulica e gás · Especificação do concreto · Outros.
- Revisões (R00, R01…): a nova marca a anterior como obsoleta (continua guardada) e avisa a equipe da obra.
- Projetos disponíveis **offline** no tablet da obra.

### 11.2 Especificação do concreto
- Inserida **manualmente**, opcional, com **vários tipos por obra**.
- Campos: nome do traço · fck · resistência para desforma · tipo (convencional/autoadensável) · slump/espalhamento · fibra e aditivos · classe de agressividade.
- Cada tipo vale para um **intervalo de pavimentos** (igual para todos os blocos, com opção de ajustar por bloco). O app usa isso no registro de concretagem e no quantitativo.

### 11.3 Verificação NBR 16055
- Projetos estruturais em **DWG**.
- Verifica: espessura mínima das paredes, tela simples ou dupla, juntas de controle, fck e resistência de desforma.
- Resultado: Conforme / Não conforme / Não foi possível verificar.
- Não conforme: **só alerta visual no projeto**, sem notificação e sem bloqueio.
- **Pendente técnico:** conferir os critérios com a NBR 16055:2022 antes de programar.

---

## Bloco 12 – Quantitativos ✅

### 12.1 Por tipo de ciclo (informado pelo administrador)
| Item | Unidade |
|---|---|
| Volume de concreto, por tipo de concreto | m³ |
| Tela soldada e reforços | kg ou unidades |
| Área de forma (do inventário) | m² |
| Platibanda, por concretagem | m³ |

### 12.2 Insumos por m² de forma (índices informados pelo usuário)
Desmoldante · espaçadores · pinos e cunhas (reposição) · **gravatas** · **protetor de gravatas**.

- O app mostra total da obra, realizado, saldo e previsão por semana e por mês. **Exportação para Excel.**

### 12.3 Em aberto (fase de integração com o HCS)
- Orçado x gasto pela planilha de orçamento da obra no HCS.
- Estoque da obra pela planilha de estoque do HCS.
- Prazo de entrega cadastrado por insumo. Alerta para a obra pedir o material quando o estoque cobrir só **prazo de entrega + 2 dias**.

---

## Bloco 13 – Indicadores e relatórios ✅

### 13.1 Painéis
| Painel | Indicadores |
|---|---|
| Planejamento | Término plano x tendência · desvio · ciclos/semana (real x plano) · apartamentos concretados no ano · liberação de módulos e jogos |
| Produtividade e equipe | Equipe por grupo e por dia · gargalos · falta de funcionários · curva de aprendizagem |
| Concreto | Previsto x realizado · perda por vazamento · uso do nível laser |
| Qualidade do processo | % de concretagens com checklist · itens com mais Não conformes · motivos de ciclos não concretados |
| Formas | Peças perdidas · m² perdido · custo de manutenção · manutenções em aberto · prazo real da serralheria |
| Empreiteiros | Ranking · evolução de preço (R$ total, R$/m³, R$/apto) |

### 13.2 Relatório semanal
- **Todo domingo** (padrão: 8h), com a semana anterior (segunda a sábado). Resumo geral + detalhe por obra.
- Enviado por **WhatsApp** (texto com destaques + PDF) e por **e-mail** (PDF). Visual em preto, cinza e laranja.
- No cadastro de cada administrador: opção **"Receber relatório semanal"**.

---

## Pendências consolidadas
| # | Pendência | Quando decidir |
|---|---|---|
| 1 | Plano pago de hospedagem (referência ≈ US$ 45/mês) | Com o app pronto |
| 2 | Quem cria e é dono das contas na nuvem (recomendado: empresa) | Na instalação |
| 3 | Registro do app no Microsoft Entra ID (login Microsoft) | Na instalação, com o administrador do Microsoft 365 |
| 4 | API oficial do WhatsApp Business (número exclusivo, modelos, custo por mensagem). Piloto com links para o app | Antes de sair do piloto |
| 5 | Troca de dados com Mega e Prevision | Na integração com o HCS |
| 6 | 1 DWG de modulação e 1 romaneio de exemplo da SH, para testar a leitura | Antes de programar o inventário |
| 7 | Nº de concretagens de platibanda da Santa Chiara | Quando validado |
| 8 | Conferir critérios da NBR 16055:2022 | Antes de programar a verificação |
| 9 | Orçado x gasto, estoque e alerta de pedido de insumos | Na integração com o HCS |

---

## Melhorias futuras
- Etiqueta com QR code em cada peça, para histórico individual de manutenção e patologias.
- Calcular a tendência sem o período de curva de aprendizagem.
- Ligar o ciclo concretado à ficha de verificação de serviço do HCS-Qualidade.
