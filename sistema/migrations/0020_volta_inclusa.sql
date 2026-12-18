-- Consolidadora: o site só dá o valor da ida e volta juntas (de todos os passageiros).
-- A volta aponta pra opção da ida em que o valor dela já está; preco da volta fica vazio.
ALTER TABLE opcoes ADD COLUMN inclusa_em INTEGER;
