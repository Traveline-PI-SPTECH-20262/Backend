SET NAMES utf8mb4;
USE traveline;

INSERT INTO cargo (cargo, idAgencia)
SELECT padrao.nome, a.idAgencia
FROM agencia a
CROSS JOIN (
    SELECT 'Administrador' AS nome
    UNION ALL SELECT 'Gerente'
    UNION ALL SELECT 'Analista'
) padrao
LEFT JOIN cargo existente ON existente.cargo = padrao.nome AND existente.idAgencia = a.idAgencia
WHERE existente.idCargo IS NULL;

INSERT INTO permissao (idTela, idCargo)
SELECT t.idTela, c.idCargo
FROM cargo c CROSS JOIN tela t
LEFT JOIN permissao existente ON existente.idTela = t.idTela AND existente.idCargo = c.idCargo
WHERE ((c.cargo = 'Administrador' AND t.tela = 'Painel Administrativo')
           OR (c.cargo = 'Gerente' AND t.tela <> 'Painel Administrativo')
           OR (c.cargo = 'Analista' AND t.tela IN (
               'Visão Geral', 'Recomendações', 'Relatórios', 'Upload de Arquivos'
           )))
  AND existente.idPermissao IS NULL;
