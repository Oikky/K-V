-- Opção de voo comprada numa consolidadora (paga em dinheiro): qual delas (Rextur, Flytour...). Vazio nos outros sites.
ALTER TABLE opcoes ADD COLUMN consolidadora TEXT;
