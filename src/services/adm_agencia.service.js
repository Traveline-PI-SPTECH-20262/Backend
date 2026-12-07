const db = require('../database/db');
const { randomInt } = require('crypto');

    async function listarAgencias() {
        const [agencias] = await db.execute(`SELECT a.idAgencia, a.nome, a.cnpj, a.email, DATE_FORMAT(a.dataCadastro, '%Y-%m-%d') AS dataCadastro, a.telefone, ca.codigo AS codigoAtivacao FROM agencia a LEFT JOIN codigo_ativacao ca ON ca.idAgencia = a.idAgencia AND ca.status = 1 WHERE a.status = 1`);
        return agencias;
    }

    async function listarCargos(idAgencia) {
    const [cargos] = await db.execute(
        "SELECT idCargo, cargo FROM cargo WHERE cargo <> 'Administrador' AND idAgencia = ? ORDER BY cargo",
        [idAgencia]
    );

    return cargos;
}


    async function buscarAgencia(idAgencia) {
        const [agencias] = await db.execute(
            'SELECT * FROM agencia WHERE idAgencia = ?',
            [idAgencia]
        );

        return agencias;
    }

    function gerarToken(nomeAgencia) {
        const prefixo = nomeAgencia
            .replace(/[^a-zA-Z]/g, '') 
            .substring(0, 3)
            .toUpperCase();

        const numeros = randomInt(0, 10000000) 
            .toString()
            .padStart(7, '0');
        return prefixo + numeros;
    }


    async function cadastrarAgencia(dados) {
        const conexao = await db.getConnection();
        try {
            await conexao.beginTransaction();

            const { nome, cnpj, email, dataCadastro, telefone } = dados;

            const [resultado] = await conexao.execute(
                `INSERT INTO agencia (nome, cnpj, email, dataCadastro, telefone) VALUES (?, ?, ?, ?, ?)`,
                [nome, cnpj, email, dataCadastro, telefone]
            );

            const idAgencia = resultado.insertId;

            await conexao.execute(
                "INSERT INTO cargo (cargo, idAgencia) VALUES ('Administrador', ?), ('Gerente', ?), ('Analista', ?)",
                [idAgencia, idAgencia, idAgencia]
            );
            await conexao.execute(
                `INSERT INTO permissao (idTela, idCargo)
                 SELECT t.idTela, c.idCargo FROM cargo c CROSS JOIN tela t
                 WHERE c.idAgencia = ? AND ((c.cargo = 'Administrador' AND t.tela = 'Painel Administrativo')
           OR (c.cargo = 'Gerente' AND t.tela <> 'Painel Administrativo')
           OR (c.cargo = 'Analista' AND t.tela IN (
               'Visão Geral', 'Recomendações', 'Relatórios', 'Upload de Arquivos'
           )))`,
                [idAgencia]
            );

            let token;
            let cadastrado = false;

            for (let tentativa = 0; tentativa < 5 && !cadastrado; tentativa++) {
                token = gerarToken(nome);
                try {
                    await conexao.execute(
                        `INSERT INTO codigo_ativacao (codigo, status, idAgencia) VALUES (?, 1, ?)`,
                        [token, idAgencia]
                    );

                    cadastrado = true;
                } catch (erro) {
                    if (erro.code !== 'ER_DUP_ENTRY') {
                        throw erro;
                    }
                }
            }

            if (!cadastrado) {
                throw new Error('Não foi possível gerar um token único.');
            }

            await conexao.commit();

            return {idAgencia, token};
        } catch (erro) {
            await conexao.rollback();
            throw erro;

        } finally {
            conexao.release();
        }
    }


    async function gerarNovoToken(idAgencia) {
        const conexao = await db.getConnection();
        try {
            await conexao.beginTransaction();

            const [agencias] = await conexao.execute(
                'SELECT nome FROM agencia WHERE idAgencia = ? AND status = 1',
                [idAgencia]
            );

            if (agencias.length === 0) {
                throw new Error('Agência não encontrada ou inativa.');
            }
            const nomeAgencia = agencias[0].nome;

            let token;
            let cadastrado = false;

            for (let tentativa = 0; tentativa < 5 && !cadastrado; tentativa++) {
                token = gerarToken(nomeAgencia);
                try {
                    await conexao.execute(
                        'UPDATE codigo_ativacao SET status = 0 WHERE idAgencia = ? AND status = 1',
                        [idAgencia]
                    );
                    await conexao.execute(
                        `INSERT INTO codigo_ativacao (codigo, status, idAgencia) VALUES (?, 1, ?)`,
                        [token, idAgencia]
                    );
                    cadastrado = true;

                } catch (erro) {
                    if (erro.code !== 'ER_DUP_ENTRY') {
                        throw erro;
                    }
                }
            }

            if (!cadastrado) {
                throw new Error('Não foi possível gerar um token único.');
            }
            await conexao.commit();
            return token;

        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async function atualizarAgencia(idAgencia, dados) {
        const { nome, cnpj, email, telefone } = dados;

        const [resultado] = await db.execute(
            `UPDATE agencia SET nome = ?, cnpj = ?, email = ?, telefone = ? WHERE idAgencia = ?`,
            [nome, cnpj, email, telefone, idAgencia]
        );

        return resultado;
    }

    // SOFT DELETE
    async function deletarAgencia(idAgencia) {
        const [resultado] = await db.execute(
            `UPDATE agencia SET status = 0 WHERE idAgencia = ? AND status = 1`, 
            [idAgencia]
        );

        return resultado;
    }

module.exports = {
    listarAgencias,
    buscarAgencia,
    cadastrarAgencia,
    atualizarAgencia,
    deletarAgencia,
    gerarNovoToken,
    listarCargos
};