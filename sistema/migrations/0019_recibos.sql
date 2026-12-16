-- Recibos (aba Recibos): os feitos no orçamento (um por orçamento) e os avulsos (sem orçamento).
-- dados = o "D" da folha do recibo em JSON (passageiros, trechos, ônibus, hospedagens, pagamento...).
CREATE TABLE recibos (
  id INTEGER PRIMARY KEY,
  orcamento_id INTEGER UNIQUE REFERENCES orcamentos(id),
  dados TEXT NOT NULL,
  feito_em TEXT NOT NULL,     -- dia em que foi feito (AAAA-MM-DD, Brasília): a aba separa por mês
  alterado_em TEXT NOT NULL
);
