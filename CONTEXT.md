# K&V — Admin

Sistema interno da K&V, agência que emite passagens aéreas pelo menor custo: em pontos (contas de programas de fidelidade que o dono gerencia) ou em dinheiro. Este arquivo é o glossário do negócio: só linguagem do domínio, sem detalhe de implementação.

> **Escopo (decidido em 2026-10-15):** o sistema substitui o Superhuman Docs inteiro (contas de pontos, entradas/saídas, beneficiários, atendimento, recibos, ponto). A gestão de contas vem primeiro e o atendimento depois.

> **Status:** rascunho. Termos marcados com *(vault)* vieram das notas internas da K&V e ainda precisam de confirmação. Nada aqui é decisão final até ser confirmado.

## Pessoas e papéis

**Dono** *(vault)*:
Conversa com o cliente, negocia e decide qual opção vai ser emitida. Gerencia as contas de pontos. Tem acesso total ao sistema: contas, entradas, saídas, configurações, valor da milha e financeiro.

**Pesquisador**:
Quem procura voos nos sites e registra as opções no sistema (hoje são duas pessoas). Recebe por hora trabalhada. No sistema, só registra o que pesquisou, bate o próprio ponto e vê quanto ganhou e quanto vai ganhar. Não vê contas, pontos, valor da milha nem o financeiro da K&V.
_Evitar_: operador, estagiário (é cargo, não papel)

**Ponto**:
Cronômetro de trabalho do pesquisador. Ele inicia o cronômetro quando começa a trabalhar e pausa quando sai (pra comer, por exemplo). As horas cronometradas são a base do que ele recebe.

**Valor da hora**:
Quanto o pesquisador recebe por hora trabalhada (hoje cerca de R$ 4,16). É definido pelo dono e pode ser diferente pra cada pesquisador.

**Jornada**:
Horas de referência por dia (hoje 4h). Não há dias fixos: o pesquisador trabalha de segunda a domingo, quando quiser e quando houver pesquisa. HIPÓTESE: a previsão da semana é o que ele ganharia fazendo a jornada em cada dia que falta até domingo (ou seja, o máximo possível), e não uma promessa.

**Fechamento semanal**:
O pagamento do pesquisador é calculado por semana: horas cronometradas × valor da hora. O pesquisador vê quanto já ganhou na semana e a previsão até o fim dela, pela jornada.

**Correção do ponto** (decidido em 2026-10-16):
Se o pesquisador esquece o cronômetro ligado (ou esquece de ligar), ele mesmo corrige a hora ou lança as horas à mão. Nada trava: o trecho fica marcado como **corrigido** (com a hora original) ou **lançado à mão**, e o dono vê isso na folha.

**Pagamento da semana** (decidido em 2026-10-16):
O dono marca a semana como **paga**, com data e valor. O pesquisador vê "Paga em ...". Semanas fechadas e não pagas ficam em destaque pro dono.

## Pontos e programas

**Programa** *(vault)*:
Programa de fidelidade onde ficam os pontos: Smiles, Latam Pass, TudoAzul, Livelo.

**Conta de pontos**:
Conta de um titular num programa, que ele colocou à disposição da K&V. A K&V usa a conta como quiser, em benefício próprio: acumula, gasta e emite pra quem decidir.
_Evitar_: cliente (no sistema antigo a página "Clientes" era, na verdade, de contas)

**Titular**:
Pessoa em cujo nome está a conta de pontos. Só cede a conta: não participa das decisões nem é cliente por causa disso. A K&V não deve nada ao titular, e o sistema não registra acerto com ele.
_Evitar_: cliente, dono dos pontos

**Cliente**:
Pessoa que compra passagem com a K&V. Um titular também pode ser cliente, mas aí são dois papéis separados. Só vira cliente no fechamento, quando o cadastro completo é feito.
_Evitar_: titular, conta

**Contato**:
Quem pediu o orçamento, anotado com nome e, se tiver, WhatsApp (o WhatsApp deixou de ser obrigatório em 2026-10-17). É pelo WhatsApp que se acham os orçamentos antigos da mesma pessoa. Se ela fechar, vira cliente.
_Evitar_: lead, cliente (antes do fechamento)

**Beneficiário**:
CPF que já voou com os pontos de uma conta. Depois que o CPF vira beneficiário, ele pode voar com aquela conta quantas vezes quiser. Um passageiro novo ocupa uma vaga; um que já é beneficiário não ocupa.
_Evitar_: passageiro (passageiro é quem voa numa emissão; beneficiário é o vínculo do CPF com a conta)

Também pode ser registrado à mão na conta (ex.: CPF que já tinha voado antes do sistema, ou cadastrado direto no programa). Nesse caso, a data informada define quando a vaga volta.

**Limite de beneficiários**:
Quantos CPFs diferentes podem ser beneficiários de uma conta. Quem define é o programa (Smiles, Latam etc.); na Azul, também depende da categoria da conta. O risco é emitir pra um CPF novo numa conta que já está no limite. O sistema avisa, sem bloquear (provisório, ver `PERGUNTAS-PRO-DONO.md`).

**Vaga de beneficiário**:
Limite de beneficiários do programa menos os CPFs que já são beneficiários da conta. O CPF do titular não ocupa vaga.

**Renovação de vagas**:
Regra pela qual um programa libera vagas de beneficiário. Muda de programa pra programa. ⚠️ A pesquisa pública (set/2026) indica, ainda sem confirmação do dono:
- **Smiles**: 25 CPFs por ano civil; zera em 1º de janeiro.
- **Latam Pass**: 24 CPFs em janela móvel; cada CPF libera a vaga 12 meses depois da emissão.
- **TudoAzul**: 5 CPFs (6 a 8 conforme a categoria da conta); não zera sozinho. A troca é manual, com 30 dias de carência antes de emitir pro CPF novo.

**Valor da milha**:
Preço de 1 milha de um programa, definido pelo dono (ex.: Smiles R$ 0,016). É com ele que se monta o preço pro cliente: milhas × valor da milha + taxa. O das configurações é só o padrão, que vem sempre; em cada combinação da proposta o dono pode mudar (decidido em 2026-10-17). Anotado por milha, não por milheiro.
_Evitar_: milheiro (usar só quando for de fato o preço de 1.000)

**Custo real da milha**:
Quanto 1 milha custou de verdade, calculado a partir do custo das entradas. Serve só de referência pro dono revisar o valor da milha; não é usado na cotação.

**Interline** *(vault)*:
Azul pelo Mundo: emissão com pontos TudoAzul em companhias parceiras, quase sempre internacional. Tratado como um "site" separado do TudoAzul.

**Clube** *(vault)*:
Assinatura mensal de um programa que entrega pontos todo mês.

**Entrada**:
Pontos que entraram numa conta. Tem um tipo e, quando houver, um custo em R$. Os tipos são:
- **Clube**: mensalidade do programa (tem custo).
- **Compra de pontos**: tem custo.
- **Transferência**: pontos vindos de outro programa (ex.: Livelo → Smiles), às vezes com bônus. O custo vem dos pontos de origem.
- **Cartão de crédito**: pontos gerados por gastos (sem custo).
- **Bônus**: promoção do programa (sem custo).
- **Estorno**: pontos que voltam de uma emissão cancelada.

**Saída**:
Pontos que saíram de uma conta. Os tipos são:
- **Emissão**: passagem emitida com os pontos.
- **Transferência**: pontos enviados pra outro programa. É uma saída na conta de origem e uma entrada na de destino.
- **Expiração**: pontos que venceram sem uso.
- **Ajuste**: correção manual quando o saldo do sistema não bate com o do programa.

**Vencimento**:
Data em que um lote de pontos expira. O sistema avisa quando há pontos perto de vencer. HIPÓTESE: o vencimento é registrado em cada entrada, porque cada lote vence numa data diferente.

## Pesquisa e decisão

**Orçamento**:
O pedido de viagem de uma pessoa, com todos os trechos e a janela de datas (ex.: 5 cidades em 3 semanas), e todas as opções de voo pesquisadas pra ele. Muitos orçamentos não fecham. Tem duas fases: pesquisa e fechamento.
_Evitar_: cotação, pedido (usar "orçamento" pro todo)

**Responsável**:
Pesquisador encarregado de um orçamento. Normalmente ele mesmo pega o orçamento da fila de novos, mas o dono também pode passar um orçamento direto pra alguém. O outro pesquisador vê que o orçamento já tem responsável.

**Trecho**:
Um deslocamento pedido dentro do orçamento, de uma origem pra um destino, com as datas ou a faixa de datas aceita.

**Opção de voo**:
Um voo encontrado num site pra um trecho, com valores e datas: horários, escalas, bagagem, taxa e preço (em dinheiro ou em milhas + taxa). Cada sentido (ida ou volta) é registrado separado.

**Fechamento**:
Momento em que o cliente aceita. Marcam-se no orçamento as opções aceitas e só então se registram o cliente e os passageiros.

**Passageiro**:
Pessoa que vai voar numa opção aceita. Pode ser o próprio cliente ou outra pessoa.

**Cadastro de pessoas** (decidido em 2026-10-17):
Cada pessoa existe uma vez só no sistema, achada pelo CPF, seja cliente, passageiro ou as duas coisas. Na viagem seguinte, quem já voou é escolhido em vez de digitado de novo. O mesmo CPF liga a pessoa aos beneficiários das contas de pontos. Os dados guardados além de nome e CPF ainda dependem do dono (ver `PERGUNTAS-PRO-DONO.md`).

**Etapa do orçamento**:
Em que ponto do caminho o orçamento está. São 8 etapas (decidido em 2026-10-15):
1. **Novo**: o pedido foi anotado e ninguém começou a pesquisar.
2. **Em pesquisa**: um pesquisador está procurando voos.
3. **Pesquisado**: as opções estão prontas, esperando o dono revisar.
4. **Enviado**: o dono mandou a proposta pra pessoa e espera a resposta.
5. **Fechado**: a pessoa aceitou; as opções aceitas estão marcadas e os passageiros, cadastrados.
6. **Emitido**: as passagens foram emitidas e têm localizador.
7. **Perdido**: a pessoa desistiu ou sumiu. O orçamento fica guardado, mas sai da fila.
8. **Cancelado**: a passagem já tinha sido emitida e foi cancelada depois.

"Pesquisado" e "Enviado" ficam separados de propósito: assim o dono vê de um lado o que ainda precisa revisar e mandar, e do outro o que está esperando resposta.
_Evitar_: status, fase

**Site** *(vault)*:
Onde a opção foi encontrada: Smiles, Latam, TudoAzul, Interline (pontos), Consolidadora e Skyscanner (dinheiro).
A **consolidadora** vende a passagem em reais: é um voo de verdade do trecho, que entra nas combinações e no resumo, e anota qual consolidadora foi (Rextur, Flytour…). O Skyscanner é só referência de preço (o teto), não entra como voo vendido. (Decidido com a Vi em 2026-12-08.)

**Taxa** *(vault)*:
Taxa de embarque. É paga em dinheiro mesmo quando a passagem sai em pontos.

**Pontos + dinheiro**:
Na TudoAzul e na Interline, o mesmo voo pode sair só em pontos ou com menos pontos e uma parte em dinheiro (na TudoAzul o dinheiro já vem com a taxa; na Interline a taxa é à parte). Ao lançar o voo, a pessoa escreve os jeitos que o site oferece numa lista (até 5 misturas) e o sistema marca o que compensa: pontos × valor da milha + dinheiro (na TudoAzul, só pontos soma a taxa). Dá pra escolher outro. Quem pesquisa e não recebe o valor da milha vê só qual compensa. (Decidido em 2026-12-25; a taxa inclusa na TudoAzul, em 2026-12-28.)

**Custo em pontos**:
Milhas × valor da milha + taxa (em pontos + dinheiro, soma o dinheiro; na TudoAzul, sem a taxa). É quanto a opção custa pra K&V quando sai em pontos.

**Preço em dinheiro**:
Quanto a passagem custa comprada direto, sem pontos (achado no Skyscanner ou no site da companhia). Serve de teto: é o que o cliente pagaria sozinho.

**Preço de venda**:
Quanto o cliente paga à K&V pela viagem inteira (todos os passageiros). Sai sozinho das milhas × valor da milha da combinação + taxas (+ trechos em dinheiro), mas o dono pode digitar um valor livre por cima (decidido em 2026-10-17). Pro dono, o que importa são as milhas; os reais são o que vai pro cliente.
_Evitar_: valor, preço final

**Recebimento**:
Pagamento do cliente à K&V por um orçamento fechado: forma (Pix, cartão, parcelado) e situação (**a receber**, **pago em parte**, **pago**). Pode-se emitir antes ou depois de receber: depende da confiança do dono na pessoa, e o sistema não impõe regra.

**A receber**:
Soma do que os clientes ainda devem à K&V.

**Lucro**:
Preço de venda menos custo. Só o dono vê; o pesquisador vê só os dados do voo.

**Lista de conferência**:
Itens que o pesquisador confere antes de marcar o orçamento como Pesquisado. A lista padrão: janela de 14 dias, bagagem, link de cada preço, pontos e dinheiro. Ela lembra, não bloqueia. Cada orçamento tem a sua: o dono ajusta conforme o pedido do cliente (ex.: "só voo direto", "só pontos"), e o pedido especial fica escrito no orçamento em vez de se perder na conversa.

**Janela de datas** *(vault)*:
Semana do dia pedido + semana seguinte (~14 dias), pesquisada para achar o dia mais barato.

## Emissão e pós-venda

**Emissão**:
Compra efetiva da passagem, sempre feita por uma pessoa da K&V no site do programa ou da companhia. Depois, registra-se no sistema, pra cada voo emitido: como saiu (pontos ou dinheiro), de qual conta (se em pontos), os passageiros (nome e CPF) e o localizador. Uma emissão em pontos gera sozinha a saída na conta. O sistema avisa, já na escolha da conta, se o CPF vai estourar o limite de beneficiários.

**Localizador** *(vault)*:
Código da reserva gerado pela companhia na emissão.

**Recibo**:
Documento entregue ao cliente depois da emissão, com nome, voos, localizador e valor pago. O dono gera no sistema e salva em PDF. O modelo atual é a base.

**Revisão**:
Conferência, antes do voo, de que a companhia não mudou horário nem voo.

**Cancelamento**:
Desfazer uma passagem já emitida. Se ela saiu em pontos, os pontos voltam pra conta como entrada do tipo estorno. Registra-se também se a K&V devolveu dinheiro ao cliente e quanto. O orçamento vai pra etapa Cancelado.

**Remarcação**:
Troca de data ou voo de uma passagem já emitida. Atualizam-se o voo e o localizador (se mudar) e registra-se o custo extra, se houver. A etapa não muda.

**Lembretes do voo**:
Três momentos de cada voo emitido: revisão, abertura do check-in e dia do voo. Aparecem no painel do dono, na lista de próximos voos.

## Financeiro

**Visão financeira**:
O que o dono acompanha no mês: vendas, lucro, a receber, custos de pontos (clube e compra), folha dos pesquisadores, taxa de fechamento (quantos orçamentos fecham a cada 10) e saldo de pontos por programa, com o valor em R$.

**Vendas do mês**:
Soma dos preços de venda dos orçamentos fechados no mês.

**Folha**:
Quanto a K&V paga aos pesquisadores no período, pelas horas cronometradas.

## Decisões das telas

Registro das escolhas feitas nos rascunhos (as variações descartadas ficam na branch `rascunhos/rodada-1`).

**Rodada 1: gestão de contas (2026-10-16)**
- **Lista de contas:** a vista principal é **por titular** (um bloco por pessoa, com as contas dela dentro), e a **tabela por conta** fica como vista secundária. Por padrão, ordena de quem tem mais pontos pra quem tem menos, com a opção de ordenar por quem tem mais programas. Motivo: o dono pensa nas pessoas, não em contas soltas.
- **Valor em R$ do saldo:** não aparece. Motivo: não é informação relevante pro dono.
- **Detalhe da conta:** extrato com coluna lateral. Os beneficiários aparecem como **bolinhas** (uma por vaga; cheia = usada). Clicar nelas abre a lista de pessoas e o cadastro manual de beneficiário.
- **Registrar entrada:** o padrão é **uma entrada por vez** (formulário com prévia do saldo), com a opção de **várias de uma vez** (planilha com "puxar os clubes do mês").

**Rodada 4: fechando a gestão de contas (2026-10-16)**
- **Registrar saída:** **uma forma por tipo** (abas). A transferência mostra "sai de → chega em" com o bônus; a expiração lista os lotes vencendo de todas as contas; no ajuste, digita-se o saldo que aparece no site do programa e o sistema calcula a diferença. Motivo: cada tipo de saída tem um jeito próprio de pensar.
- **Nova conta:** **formulário único**, com titular existente ou novo.
- **Configurações dos programas:** a base é o **valor da milha com exemplo** ("uma emissão de 60.000 milhas custa R$ 960 + taxa"). O valor também pode ser **digitado**, não só arrastado, porque a diferença é milimétrica. Os níveis da Azul abrem numa janela. Novas versões dessa base foram pra rodada 5.
- **Lista de contas:** os filtros viram **listas de seleção**. Na tabela, clicar no nome da coluna ordena como no Windows: 1º clique do maior pro menor, 2º do menor pro maior, 3º desliga.

**Rodada 5: programas e lista de contas (2026-10-16)**
- **Configurações dos programas:** **um programa por vez** (abas Smiles, Latam Pass, TudoAzul), com botões **− e +** pro ajuste fino do valor da milha, régua, exemplo de emissão e as regras de beneficiário na mesma tela. Motivo: bom de usar no celular, que é onde o dono mais mexe.
- **Tabela de contas:** a vista **por titular** continua sendo a principal; a tabela é secundária. Na tabela, a ordem padrão é **titular de A a Z** e, no mesmo titular, **programa de A a Z**, então as contas da mesma pessoa ficam uma embaixo da outra. Clicar no nome das colunas **ordena por várias delas**, na ordem dos cliques: ex.: Programa e depois Saldo agrupa por programa e, dentro dele, do maior saldo pro menor. O cabeçalho mostra a prioridade (1, 2...). 1º clique: texto de A a Z, número do maior pro menor; 2º inverte; 3º tira a coluna. Um botão "Ordem: ..." limpa tudo e volta pro A a Z. No celular a tabela é a mesma do PC (rola pro lado, com o titular fixo à esquerda), não vira cartões.

**Rodada 6: ponto do pesquisador (2026-10-17)**
- **Ponto (pesquisador):** **cronômetro ao lado da semana**. O cronômetro fica fixo à esquerda (no celular, em cima) e a semana aparece em barras por dia, com a jornada de 4h tracejada e os dias que faltam desenhados como previsão. Tocar num dia mostra os trechos dele, com "Corrigir" e "Esqueci de ligar". Depois de 10h ligado, aparece o aviso "Esqueceu de pausar?". O menu do pesquisador mostra só Orçamentos e Ponto, com um mini cronômetro.
- **Folha (dono):** **um cartão por pesquisador**, com quem está trabalhando agora, a semana dia a dia, as correções (hora original e quanto mudou) e "Marcar como pago" com valor e data. A janela de pagamento lista as correções da semana pra conferir antes. Motivo: bom no celular.
- **Valor da hora:** o novo valor vale a partir do dia da mudança; as horas já trabalhadas ficam com o valor antigo (suposição, a confirmar).

**Rodada 7: clientes e passageiros (2026-10-17)**
- **Lista de clientes:** **um cartão por cliente** (quem paga), com WhatsApp, quanto falta receber, próximo voo, última viagem e com quem viaja. A busca acha por nome, CPF ou WhatsApp, e também acha o cliente pelo nome de quem viaja com ele. Filtros "A receber" e "Voam em 30 dias". A vista secundária "Todas as pessoas" é uma tabela (clientes e passageiros) que ordena por várias colunas, como a de contas.
- **Ficha da pessoa:** **viagens no meio e coluna lateral** (como o detalhe da conta), com os dados, quem viaja junto e as contas de pontos em que o CPF já voou ou de que é titular. Cada viagem mostra trechos, passageiros, pontos ou dinheiro, localizador, venda e situação do pagamento. Avisa quando o passaporte vence menos de 6 meses depois de um voo internacional.
- **Nova pessoa:** só pra quem já era cliente antes do sistema (no dia a dia, o cadastro acontece no fechamento). Se o CPF já existe, não deixa cadastrar de novo e oferece abrir o cadastro existente.

**Rodada 8: orçamentos, fila e pesquisa (2026-10-17)**
A primeira versão foi rejeitada ("informação demais, não parece com o resto, visual feio"). Foi refeita no jeito da referência do HubSpot e ajustada com o usuário, peça por peça:
- **Fila (`orcamentos.html`):** números grandes no topo (abertos, pra revisar, esperando resposta, fechados); "Pra revisar" com o primeiro cartão em laranja cheio; "Todos os orçamentos" com pílulas por fase, na ordem do começo do caminho pro fim (Novo → Em pesquisa → Enviado → Fechado; perdidos e cancelados por último).
- **Cartão da fila:** avatar com iniciais + nome e sobrenome + WhatsApp; rota em **siglas** (GRU → LIS; ida e volta mostra só a ida); cidade, tipo e pessoas embaixo; "Datas" e a etapa em bolinhas **grudadas no fundo** (todos os cartões com o mesmo formato). O cartão inteiro abre o orçamento. Rota que não cabe **anda sozinha** de um lado pro outro e para se arrastar.
- **Recorte com 3 barras:** o canto de cima à direita de todo cartão é um recorte de verdade (60 × 60 px, curvas suaves) com um botão de 3 barras que abre as ações (fila: abrir, editar pedido, duplicar, WhatsApp, apagar com confirmação; opção de voo: abrir link do preço, editar, repetir, apagar).
- **Orçamento (`orcamento.html`):** rota grande em uma linha (encolhe pra caber); datas, pessoas e opções em números grandes; pedido especial numa pílula; lista de conferência atrás de um botão ("Conferência 2/5"). Trechos em **abas grandes** e dias como **mini calendário** (só os dias com opção).
- **Opção de voo:** horário grande numa linha só; **pontos + taxa** em destaque e o custo total pequeno embaixo (só o dono); etiquetas (escalas, mala, avisos do pedido) e valor grudados no fundo; etiquetas que não cabem andam sozinhas. Pro dono, a de menor custo fica em laranja.
- **Nova opção / Editar:** painel lateral que fica aberto pra lançar várias seguidas (Enter salva; tecla N abre). Se mexeu e tenta sair sem salvar, pergunta "Salvar antes de sair?".
- **Novo orçamento:** versão única (quem pediu, viagem, passageiros, pedido especial; a lista de conferência vem fechada).

**Rodada 9: proposta, fechamento e emissão (2026-10-17, em revisão)**
Uma versão só de cada tela, no jeito da rodada 8. Uma trilha no topo (Pesquisa → Proposta → Fechamento → Emissão) liga as quatro telas do orçamento; na fila, o cartão abre direto a tela do que falta fazer.
- **Proposta (`proposta.html`):** o sistema já sugere 2 combinações (uma opção de voo por trecho): "Mais barata" e, quando der diferente, "Só voo direto" ou "Com mala". O dono troca qualquer voo num painel lateral (com o "+ R$" ou "− R$" de cada troca) e pode ter até 3 combinações. **As milhas vêm em destaque**, somadas por programa; ao lado, o **valor da milha daquela combinação**, que começa no padrão das configurações e muda com − e + (0,0005) ou digitado. O preço pro cliente sai calculado (milhas × valor da milha + taxas); "Digitar outro valor" deixa pôr um preço livre, mostrando a diferença do calculado. Avisa se ficar acima do preço em dinheiro. O valor da milha fica atrás do botão "Alterar valor das milhas", que abre uma janela (no cartão aparecem só as milhas e o valor usado). Esse preço é o **à vista (Pix ou dinheiro)**; o **parcelado** é outro preço, digitado à mão, com o número de vezes (padrão 10). Se ficar vazio, não se oferece parcelado. Na mensagem vai "R$ X no Pix ou dinheiro ou R$ Y em até 10x de R$ Z". No fechamento, se a pessoa parcelar, vale o preço parcelado. A mensagem pro WhatsApp se monta sozinha, sem custo nem lucro. "Marcar como enviada" leva pra Enviado; depois aparecem "Ela aceitou" e "Desistiu" (com motivo).
- **Fechamento (`fechamento.html`):** quatro passos na mesma tela: qual ela aceitou (o cartão escolhido fica laranja), quem paga (já vem o cliente ligado ao contato, ou cadastra com nome e WhatsApp preenchidos), quem voa (busca pelo cadastro, "costumam ir" com quem já viajou junto, ou pessoa nova) e recebimento (Pix, cartão ou parcelado; quanto já recebeu). Avisa passaporte faltando ou vencendo em voo internacional. Dá pra fechar faltando passageiro.
- **Emissão (`emissao.html`):** um cartão por voo. Em pontos, o sistema **sugere a conta**: com saldo, sem estourar vagas, com menos CPFs novos e usando antes os pontos que vão vencer. Trocar abre a lista de contas com busca. Digita o localizador e registra: a saída entra sozinha na conta. Com todos os voos emitidos, o orçamento vai pra Emitido.
- **Suposição a confirmar:** pergunta 13 (2 ou 3 combinações).

**Lista de contas, uma linha por pessoa (2026-12-26)**
Substitui as vistas "por titular" e "tabela" das rodadas 1, 4 e 5.
- **Tabela:** uma linha por titular, como no Coda, e cada programa com saldo, situação e CPFs (com barrinha). A ordem por várias colunas continua. Motivo: o nome repetido em várias linhas confundia.
- **Busca que entende frases:** no lugar das listas de seleção. Aceita "sem", "até", "entre", "ou" e nomes ("smiles 50 mil sem clube"). Condição negada sem programa ("sem clube") vale pra pessoa inteira. A conta que bate ganha fundo; nenhuma célula é apagada, pra grade não sumir.
- **Situação da conta:** normal, senha, em análise, suspensa ou bloqueada. O dono troca na tela da conta. O que estava anotado no documento antigo já veio marcado. Conta com problema não é sugerida na emissão: fica no fim da lista e, se escolhida na mão, avisa (não bloqueia).

**Regras gerais de tela (2026-10-16)**
- **Celular é prioridade:** o dono usa o sistema principalmente no **celular**; os pesquisadores, no **computador**. O celular precisa estar impecável.
- **Lista longa vira busca:** toda seleção com muitas opções deixa digitar, e o que se escreve filtra as opções antes de escolher.
- **Voltar desfaz o último passo:** ver `PRODUCT.md`.

**Revisão de UI/UX (2026-10-22)**
- **Todo clique responde:** o botão que grava fica ocupado (girador no lugar do texto, travado) até o servidor responder, e uma linha laranja corre no topo enquanto algo grava ou carrega. Gravação automática (proposta, fechamento) não trava botão.
- **Tudo tem volta:** aviso com "Desfazer" (8 s) depois de ações simples. Emissão: menu no cartão do voo com "Corrigir localizador ou observação", "Lancei errado: desfazer" (some o registro, os pontos voltam pros mesmos lotes, o orçamento volta pra Fechado) e "A passagem foi cancelada" (pontos que o programa devolveu entram como estorno, valor devolvido ao cliente fica anotado, o CPF continua ocupando a vaga por padrão; tudo cancelado = orçamento Cancelado). Fechamento: "Desfazer fechamento" enquanto não houver voo emitido (volta pra Enviado). Entrada e saída: corrigir (data, observação; pontos, custo e vencimento onde não bagunça o resto) e apagar (a saída devolve os pontos pros lotes; transferência apaga as duas pontas; lote já usado não se apaga).
- **De qual lote saiu cada saída** fica anotado (tabela `consumos`); saídas antigas, sem anotação, devolvem enchendo os lotes que vencem antes.
- **Observação em tudo:** entrada, saída, transferência e emissão, até 2.000 caracteres, editável no detalhe. As do documento antigo vieram inteiras (campo "Informações"), ligadas à linha original.
- **Extrato clicável:** tocar numa linha abre o detalhe (voo, passageiros, localizador, de quais lotes saiu, quem usou o lote, a outra ponta da transferência, a linha do documento antigo, quem lançou).
- **Vaga extra de beneficiário:** quando o programa libera mais CPFs pra uma conta. Soma no limite até a data escolhida, ou até alguém tirar.
- **Fechamento:** "Quem paga" virou **Cliente** (quem está comprando) e "Quem voa" virou **Passageiros** (os nomes que vão na passagem). O cliente entra como passageiro sozinho; "também viaja" desmarcado tira ele.
- **Recebimento:** 3 versões no ar pra escolher (A resumo com barra, B recibo, C cartões; seletor em cima do bloco). Escolhida a versão, as outras saem.