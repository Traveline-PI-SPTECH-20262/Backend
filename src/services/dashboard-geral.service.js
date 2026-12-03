const db = require('../database/db');

const MESES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const VIAS = [
    { chave: 'viaAerea', titulo: 'Via aérea', meio: 'Avião', icone: '🛬' },
    { chave: 'viaTerrestre', titulo: 'Via terrestre', meio: 'Ônibus', icone: '🚗' },
    { chave: 'viaMaritima', titulo: 'Via marítima', meio: 'Navio', icone: '🛥️' },
    { chave: 'viaFluvial', titulo: 'Via fluvial', meio: 'Barco', icone: '🌊' }
];

function variacao(atual, anterior) {
    if (anterior <= 0) return null;

    const percentual = (atual - anterior) / anterior * 100;
    return Number(percentual.toFixed(1));
}

// Se o meio não for informado, soma todos os transportes.
function somar(linhas, meio) {
    let total = 0;

    for (const linha of linhas) {
        if (!meio || linha.meio === meio) {
            total += Number(linha.total);
        }
    }

    return total;
}

function contarPaises(linhas) {
    const ids = [];

    for (const linha of linhas) {
        if (Number(linha.total) > 0 && !ids.includes(linha.idpais)) {
            ids.push(linha.idpais);
        }
    }

    return ids.length;
}

function agrupar(linhas, campo) {
    const grupos = [];

    for (const linha of linhas) {
        const nome = linha[campo] || 'Não informado';
        let grupo = grupos.find(function (item) {
            return item.nome === nome;
        });

        if (!grupo) {
            grupo = { nome: nome, valor: 0 };
            grupos.push(grupo);
        }

        grupo.valor += Number(linha.total);
    }

    grupos.sort(function (a, b) {
        if (a.valor === b.valor) return a.nome.localeCompare(b.nome);
        return b.valor - a.valor;
    });

    return grupos;
}

function montarKpis(atuais, anteriores, meses, ufs) {
    const totalAtual = somar(atuais);
    const totalAnterior = somar(anteriores);

    const formatarNumero = (valor) =>
        Number(valor).toLocaleString('pt-BR');

    const formatarPercentual = (valor) => {
        if (valor === null) return 'Sem comparação';

        const sinal = valor > 0 ? '+' : '';
        return sinal + valor.toLocaleString('pt-BR', {
            maximumFractionDigits: 1
        }) + '%';
    };

    const evolucao = variacao(totalAtual, totalAnterior);

    const mercados = agrupar(atuais, 'nome');
    const principalMercado = mercados[0];

    const participacaoMercado = principalMercado && totalAtual > 0
        ? (principalMercado.valor / totalAtual) * 100
        : 0;

    const dadosSazonalidade = montarSazonalidade(meses);
    const mesDestaque = [...dadosSazonalidade]
        .sort((a, b) => b.valor - a.valor)[0];

    const transportes = agrupar(atuais, 'meio');
    const transporteDestaque = transportes[0];
    const participacaoTransporte = transporteDestaque && totalAtual > 0
        ? (transporteDestaque.valor / totalAtual) * 100
        : 0;

    const estados = ufs.map(uf => ({
        nome: uf.nome,
        valor: Number(uf.valor)
    }));

    const estadoDestaque = estados.sort((a, b) => b.valor - a.valor)[0];

    const totalEstados = estados.reduce((total, uf) => total + uf.valor, 0);

    const participacaoEstado = estadoDestaque && totalEstados > 0
        ? (estadoDestaque.valor / totalEstados) * 100
        : 0;

    return [
        {
            chave: 'evolucaoDemanda',
            titulo: 'Evolução da demanda',
            valor: formatarPercentual(evolucao),
            detalhe: `${formatarNumero(totalAtual)} turistas no ano selecionado`,
            icone: '📈'
        },
        {
            chave: 'mercadosDestaque',
            titulo: 'Mercado emissor em destaque',
            valor: principalMercado?.nome || 'Sem dados',
            detalhe: principalMercado
                ? `${formatarNumero(principalMercado.valor)} turistas`
                : 'Nenhum mercado identificado',
            icone: '🌎'
        },
        {
            chave: 'participacaoMercados',
            titulo: 'Participação dos mercados',
            valor: participacaoMercado.toFixed(1).replace('.', ',') + '%',
            detalhe: principalMercado
                ? `Participação de ${principalMercado.nome}`
                : 'Sem dados disponíveis',
            icone: '📊'
        },
        {
            chave: 'sazonalidadeTuristica',
            titulo: 'Sazonalidade turística',
            valor: mesDestaque?.nome || 'Sem dados',
            detalhe: mesDestaque
                ? `${formatarNumero(mesDestaque.valor)} turistas no mês`
                : 'Sem dados disponíveis',
            icone: '📅'
        },
        {
            chave: 'preferenciaTransporte',
            titulo: 'Modalidade mais utilizada',
            valor: transporteDestaque?.nome || 'Sem dados',
            detalhe: transporteDestaque
                ? `${participacaoTransporte.toFixed(1).replace('.', ',')}% das chegadas`
                : 'Sem dados disponíveis',
            icone: '✈️'
        },
        {
            chave: 'distribuicaoGeografica',
            titulo: 'UF com maior volume',
            valor: estadoDestaque?.nome || 'Sem dados',
            detalhe: estadoDestaque
                ? `${participacaoEstado.toFixed(1).replace('.', ',')}% das chegadas por UF`
                : 'Sem dados disponíveis',
            icone: '📍'
        }
    ];
}



function montarOportunidades(atuais, anteriores) {
    const oportunidades = [];
    const paisesAtuais = agrupar(atuais, 'nome');
    const paisesAnteriores = agrupar(anteriores, 'nome');
    const totalAtual = somar(atuais);

    for (const pais of paisesAtuais) {
        if (pais.valor <= 0) continue;
        if (oportunidades.length === 5) break;

        const anterior = paisesAnteriores.find(function (item) {
            return item.nome === pais.nome;
        });

        let totalAnterior = 0;
        if (anterior) totalAnterior = anterior.valor;

        const mudanca = variacao(pais.valor, totalAnterior);

        let participacao = 0;
        if (totalAtual > 0) {
            participacao = Number((pais.valor / totalAtual * 100).toFixed(2));
        }

        let oportunidade = 'Média';
        if (oportunidades.length < 3) oportunidade = 'Alta';

        oportunidades.push({
            pais: pais.nome, variacao: mudanca, participacao: participacao,
            oportunidade: oportunidade
        });
    }

    return oportunidades;
}

function montarSazonalidade(meses) {
    const sazonalidade = [];

    for (let indice = 0; indice < MESES.length; indice++) {
        let total = 0;

        for (const linha of meses) {
            const mes = String(linha.mes).trim().toLowerCase().replace('ç', 'c');
            const nomeMes = MESES[indice].toLowerCase().replace('ç', 'c');

            if (mes === nomeMes || Number(mes) === indice + 1) {
                total += Number(linha.total);
            }
        }

        sazonalidade.push({ nome: MESES[indice], valor: total });
    }

    return sazonalidade;
}

async function getGeral(idAgencia, filtros = {}) {
    // Todos os dados vêm da mesma importação concluída.
    const [planilhas] = await db.execute(
        `SELECT idplanilha, caminho, dataHora FROM planilha
         WHERE agencia_idAgencia = ? AND situacao = 'CONCLUIDA'
         ORDER BY idplanilha DESC LIMIT 1`,
        [idAgencia]
    );

    if (planilhas.length === 0) {
        return { planilha: null, semDados: true };
    }

    const planilha = planilhas[0];
    const [paises] = await db.execute(
        `SELECT t.ano, p.idpais, p.nome, p.continente, m.tipo AS meio,
                SUM(t.quantidade_turistas) AS total
         FROM turista_por_pais_mes t
         JOIN pais p ON p.idpais = t.pais_idpais
         JOIN meio m ON m.idmodal = t.meio_idmodal
         WHERE t.planilha_idplanilha = ?
         GROUP BY t.ano, p.idpais, p.nome, p.continente, m.tipo`,
        [planilha.idplanilha]
    );

    // Opções dos filtros: sempre calculadas SEM filtro, para os selects não "encolherem".
    const anosDisponiveis = [];
    const continentesDisponiveis = [];

    for (const pais of paises) {
        const anoPais = Number(pais.ano);
        if (Number.isInteger(anoPais) && anoPais > 0 && !anosDisponiveis.includes(anoPais)) {
            anosDisponiveis.push(anoPais);
        }
        if (pais.continente && !continentesDisponiveis.includes(pais.continente)) {
            continentesDisponiveis.push(pais.continente);
        }
    }

    if (anosDisponiveis.length === 0) return { planilha: planilha, semDados: true };

    anosDisponiveis.sort(function (a, b) { return b - a; }); // mais recente primeiro
    continentesDisponiveis.sort(function (a, b) { return a.localeCompare(b); });

    // Só aceita filtro que realmente exista nos dados (ignora valor inválido).
    const filtrarAno = anosDisponiveis.includes(Number(filtros.ano));
    const filtrarContinente = continentesDisponiveis.includes(filtros.continente);

    const ano = filtrarAno ? Number(filtros.ano) : anosDisponiveis[0];
    const anoAnterior = ano - 1;
    const primeiroAno = anosDisponiveis[anosDisponiveis.length - 1];
    const continente = filtrarContinente ? filtros.continente : null;

    // Linhas do continente selecionado (ou todas), ainda sem filtrar o ano.
    const linhasContinente = paises.filter(function (linha) {
        return !continente || linha.continente === continente;
    });

    // Linhas dos gráficos: respeitam o ano escolhido (ou todos os anos).
    const linhasAno = paises.filter(function (linha) {
        return !filtrarAno || Number(linha.ano) === ano;
    });
    const linhasGrafico = linhasAno.filter(function (linha) {
        return !continente || linha.continente === continente;
    });

    // UFs: a tabela é por DESTINO, então só dá para filtrar por ano (não por continente de origem).
    let sqlUfs = `SELECT u.sigla AS nome, SUM(t.quantidade_turista) AS valor
                  FROM turista_por_estado_mes t
                  JOIN uf u ON u.iduf = t.uf_iduf
                  WHERE t.planilha_idplanilha = ?`;
    const paramsUfs = [planilha.idplanilha];

    if (filtrarAno) {
        sqlUfs += ' AND t.ano = ?';
        paramsUfs.push(String(ano));
    }

    sqlUfs += ' GROUP BY u.iduf, u.sigla ORDER BY valor DESC, u.sigla';
    const [ufs] = await db.execute(sqlUfs, paramsUfs);

    // Sazonalidade: filtra por ano e por continente (precisa do JOIN com país).
    let sqlMeses = `SELECT t.mes, SUM(t.quantidade_turistas) AS total
                    FROM turista_por_pais_mes t
                    JOIN pais p ON p.idpais = t.pais_idpais
                    WHERE t.planilha_idplanilha = ?`;
    const paramsMeses = [planilha.idplanilha];

    if (filtrarAno) {
        sqlMeses += ' AND t.ano = ?';
        paramsMeses.push(String(ano));
    }

    if (continente) {
        sqlMeses += ' AND p.continente = ?';
        paramsMeses.push(continente);
    }

    sqlMeses += ' GROUP BY t.mes';
    const [meses] = await db.execute(sqlMeses, paramsMeses);

    // KPIs e oportunidades comparam o ano escolhido com o anterior, dentro do continente escolhido.
    const atuais = linhasContinente.filter(function (linha) {
        return Number(linha.ano) === ano;
    });
    const anteriores = linhasContinente.filter(function (linha) {
        return Number(linha.ano) === anoAnterior;
    });

    const topPaises = agrupar(linhasGrafico, 'nome').slice(0, 10);
    for (const pais of topPaises) {
        const origem = linhasGrafico.find(function (linha) {
            return linha.nome === pais.nome;
        });
        pais.continente = origem.continente;
    }

    for (const uf of ufs) uf.valor = Number(uf.valor);

    let periodo = String(ano);
    if (!filtrarAno && primeiroAno !== ano) periodo = primeiroAno + '–' + ano;

    return {
        planilha: planilha,
        semDados: false,
        periodo: periodo,
        ano: ano,
        anoAnterior: anoAnterior,
        filtros: {
            ano: filtrarAno ? ano : null,
            continente: continente,
            anosDisponiveis: anosDisponiveis,
            continentesDisponiveis: continentesDisponiveis
        },
        kpis: montarKpis(atuais, anteriores, meses, ufs),
        // O gráfico de continentes continua mostrando todos (só respeita o ano), para dar para comparar.
        continentes: agrupar(linhasAno, 'continente'),
        paises: topPaises,
        ufs: ufs,
        sazonalidade: montarSazonalidade(meses),
        oportunidades: montarOportunidades(atuais, anteriores)
    };
}

module.exports = { getGeral };