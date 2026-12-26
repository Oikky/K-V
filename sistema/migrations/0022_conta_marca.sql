-- Problema marcado numa conta de pontos (vazio = conta normal). O que veio anotado do Superhuman já entra marcado.
ALTER TABLE contas ADD COLUMN marca TEXT CHECK (marca IN ('senha', 'suspensa', 'bloqueada', 'analise'));
UPDATE contas SET marca = CASE
  WHEN obs LIKE '%Situação no Superhuman: Senha%' THEN 'senha'
  WHEN obs LIKE '%Situação no Superhuman: Suspensa%' THEN 'suspensa'
  WHEN obs LIKE '%Situação no Superhuman: Bloqueada%' THEN 'bloqueada'
  WHEN obs LIKE '%Situação no Superhuman: Conta%An_lise%' THEN 'analise' END;
