const {GoogleGenAI} = require('@google/genai')
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
})

const db = require('../database/db');
const { getRecomendacoes } = require('./recomendacoes.service')

async function podeGerarRelatorio(idUsuario, idAgencia) {
    const ultimoRelatorio = await db.execute(
        `SELECT dataCriacao FROM relatorio WHERE usuario_idusuario = ? ORDER BY dataCriacao DESC LIMIT 1`, [idUsuario]
    );


    const ultimaRecomendacao = await db.execute(
        `SELECT dataGeracao FROM recomendacoes WHERE idAgencia = ? ORDER BY dataGeracao DESC LIMIT 1`, [idAgencia]
    );

    if (ultimaRecomendacao[0].length === 0 || !ultimaRecomendacao[0][0].dataGeracao) {
        return false;
    }

    if (ultimoRelatorio[0].length === 0 || !ultimoRelatorio[0][0].dataCriacao) {
        return true;
    }

    if (ultimoRelatorio[0].length > 0 && JSON.stringify(ultimoRelatorio[0][0].dataCriacao).toString().substring(1, 11) === JSON.stringify(ultimaRecomendacao[0][0].dataGeracao).toString().substring(1, 11)) {
        return false;
    }

    return true;
}

async function gerarRelatorio(idUsuario, idAgencia) {
    let relatorios = {
        recomendacoes: [],
        estados: [],
    }
    
    const recomendacoes = await getRecomendacoes(idAgencia);
    const dataCriacaoRelatorio = await db.execute(`
        SELECT dataGeracao FROM recomendacoes WHERE idAgencia = ? ORDER BY dataGeracao DESC LIMIT 1
    `, [idAgencia]);

    if (dataCriacaoRelatorio[0].length === 0 || !dataCriacaoRelatorio[0][0].dataGeracao) {
        return relatorios;
    }

    const dataCriacao = JSON.stringify(dataCriacaoRelatorio[0][0].dataGeracao).substring(1, 11);
    console.log('Data de criação do relatório:', dataCriacao);

    if (relatorios.recomendacoes.length === 0) {
        const prompt = `Te passarei algumas recomendaçoes sobre ${recomendacoes.recomendacoes.length} países que mais enviam turístas. Gere um relatório com titulo, mensagem e descricao para cada recomendação. Organize os relatorios em um JSON array bruto ({ recomendacoes: [...] }), onde cada objeto do array representa uma recomendação. O título deve ser uma frase curta, a mensagem deve ser um resumo curto contando a parte mais importante, a descrição deve conter detalhes sobre a recomendação e em hipótese alguma deve passar de 100 caracteres. Aqui estão as recomendações: ${JSON.stringify(recomendacoes.recomendacoes)}. Importante: NÃO inclua blocos de código nem acento grave, apenas o JSON array bruto (siga exatamente a sintaxe de um JSON, qualquer caractere fora do lugar e/ou inválido quebrará o código JSON.parse()).`
        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            contents: prompt,
            config: {
                temperature: 0.7,
                maxOutputTokens: 10000
            }
        })
        const resposta = JSON.parse(response.text);
        relatorios.recomendacoes = Array.isArray(resposta.recomendacoes) ? resposta.recomendacoes : Array.isArray(resposta) ? resposta : [];

        console.log('Relatório gerado com sucesso:', relatorios.recomendacoes)
    }

    if (relatorios.estados.length === 0) {
        const prompt = `Te passarei algumas recomendaçoes sobre ${recomendacoes.estados.length} estados com mais entradas de turistas. Gere um relatório com titulo, mensagem e descricao para cada recomendação. Organize os relatorios em um JSON array bruto ({ estados: [...] }), onde cada objeto do array representa uma recomendação. O título deve ser uma frase curta, a mensagem deve ser um resumo curto contando a parte mais importante, a descrição deve conter detalhes sobre a recomendação e em hipótese alguma deve passar de 100 caracteres. Aqui estão as recomendações: ${JSON.stringify(recomendacoes.estados)}. Importante: NÃO inclua blocos de código nem acento grave, apenas o JSON array bruto (siga exatamente a sintaxe de um JSON, qualquer caractere fora do lugar e/ou inválido quebrará o código JSON.parse()).`
        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            contents: prompt,
            config: {
                temperature: 0.7,
                maxOutputTokens: 10000
            }
        })
        const resposta = JSON.parse(response.text);
        relatorios.estados = Array.isArray(resposta.estados) ? resposta.estados : Array.isArray(resposta) ? resposta : [];
        
        console.log('Relatório gerado com sucesso:', relatorios.estados)
    }

    if (relatorios.recomendacoes.length > 0 && relatorios.estados.length > 0) {
        for (const recomendacao of relatorios.recomendacoes) {
            try {
                console.log('Inserindo recomendação no banco de dados:', recomendacao);
                await db.execute(
                    `INSERT INTO relatorio (titulo, mensagem, descricao, dataCriacao, usuario_idusuario)
                    VALUES (?, ?, ?, ?, ?)`,
                    [recomendacao.titulo, recomendacao.mensagem, recomendacao.descricao, dataCriacao, idUsuario]
                );
            } catch (error) {
                console.error('Erro ao inserir recomendação no banco de dados:', error);
                throw error;
            }
        }

        for (const estado of relatorios.estados) {
            try {
                console.log('Inserindo estado no banco de dados:', estado);
                await db.execute(
                    `INSERT INTO relatorio (titulo, mensagem, descricao, dataCriacao, usuario_idusuario)
                     VALUES (?, ?, ?, ?, ?)`,
                    [estado.titulo, estado.mensagem, estado.descricao, dataCriacao, idUsuario]
                );
            } catch (error) {
                console.error('Erro ao inserir estado no banco de dados:', error);
                throw error;
            }
        }
    }

    return relatorios
}

async function getRelatorios(idUsuario) {
    try {
        const dataCriacaoRelatorio = await db.execute(`
            SELECT dataCriacao FROM relatorio WHERE usuario_idusuario = ? ORDER BY dataCriacao DESC LIMIT 1
        `, [idUsuario]);

        if (dataCriacaoRelatorio[0].length === 0 || !dataCriacaoRelatorio[0][0].dataCriacao) {
            return [];
        }

        const dataCriacao = JSON.stringify(dataCriacaoRelatorio[0][0].dataCriacao).substring(1, 11);

        const relatorios = await db.execute(
            `SELECT * FROM relatorio WHERE usuario_idusuario = ? AND dataCriacao = ? ORDER BY criado_em DESC`, [idUsuario, dataCriacao]
        );
        return relatorios[0];
    } catch (error) {
        console.error('Erro ao buscar relatórios:', error);
        throw error;
    }
}

module.exports = { podeGerarRelatorio, gerarRelatorio, getRelatorios }