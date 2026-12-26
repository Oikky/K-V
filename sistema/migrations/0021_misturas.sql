-- TudoAzul e Interline: o mesmo voo pode sair só em pontos ou em pontos + dinheiro.
-- milhas + dinheiro = o jeito escolhido (dinheiro em centavos, por pessoa, fora a taxa; vazio = só pontos).
-- misturas = tudo o que foi comparado, [[milhas, centavos], ...], a primeira é só pontos (vazio = não comparou).
ALTER TABLE opcoes ADD COLUMN dinheiro INTEGER;
ALTER TABLE opcoes ADD COLUMN misturas TEXT;
