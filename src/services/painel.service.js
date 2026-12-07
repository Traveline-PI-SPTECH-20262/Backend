const db = require('../database/db');

function getfuncionarios(idagencia) {
    const listafuncionarios = db.execute(`SELECT u.*, c.cargo FROM usuario u JOIN cargo c ON c.idCargo = u.idCargo WHERE u.idAgencia = ?`, [idagencia])
    return listafuncionarios;
}

async function listarCargos(idAgencia) {
    const [listaCargos] = await db.execute(`SELECT c.idCargo, c.cargo, c.criado_em, GROUP_CONCAT(t.tela SEPARATOR ', ') AS telas FROM cargo AS c LEFT JOIN permissao AS p ON p.idCargo = c.idCargo LEFT JOIN tela AS t ON p.idTela = t.idTela WHERE c.idAgencia = ? AND c.idCargo NOT IN (SELECT idCargo FROM permissao WHERE idTela = 6) GROUP BY c.idCargo, c.cargo, c.criado_em ORDER BY c.idCargo `, [idAgencia]);
    const cargosPermissoes = [];
    for (let i = 0; i < listaCargos.length; i++) {
        const cargoAtual = listaCargos[i];
        let modeloCargo = { idCargo: cargoAtual.idCargo, cargo: cargoAtual.cargo, criado_em: cargoAtual.criado_em, telas: [] };
        if (cargoAtual.telas != null) {
            modeloCargo.telas = cargoAtual.telas.split(', ').map(tela => tela.trim());
        }

        cargosPermissoes.push(modeloCargo);
    }
    return cargosPermissoes;
}

async function atualizarCargo(idCargo, { cargo, telas }) {
    const conexao = await db.getConnection();

    try {

        // atualizar

        await conexao.beginTransaction();



        await conexao.execute(
            'UPDATE cargo SET cargo = ? WHERE idCargo = ?',
            [cargo.trim(), idCargo]
        );
        await conexao.execute(
            'DELETE FROM permissao WHERE idCargo = ?',
            [idCargo]
        );

        for (let i = 0; i < telas.length; i++) {
            const nomeTela = telas[i];
            const [telasEncontradas] = await conexao.execute(
                'SELECT idTela FROM tela WHERE tela = ? AND idTela <> 6',
                [nomeTela]
            );

            if (telasEncontradas.length === 0) {
                const erro = new Error(`Tela inválida: ${nomeTela}`);
                erro.statusCode = 400;
                throw erro;
            }

            await conexao.execute(
                'INSERT INTO permissao (idTela, idCargo) VALUES (?, ?)',
                [telasEncontradas[0].idTela, idCargo]
            );
        }

        await conexao.commit();
        return { message: 'Cargo e permissões atualizados com sucesso.' };
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

async function atualizarFuncionario(idFuncionario, { nome, cargo, email }) {
    try {
        const [cargos] = await db.execute(
            'SELECT c.idCargo FROM cargo c JOIN usuario u ON u.idAgencia = c.idAgencia WHERE u.idusuario = ? AND c.cargo = ?',
            [idFuncionario, cargo.trim()]
        );
        if (cargos.length === 0) {
            const erro = new Error('Cargo não encontrado para a agência do funcionário.');
            erro.statusCode = 400;
            throw erro;
        }
        const [resultado] = await db.execute(
            'UPDATE usuario SET nome = ?, idCargo = ?, email = ? WHERE idUsuario = ?',
            [nome.trim(), cargos[0].idCargo, email.trim(), idFuncionario]
        );
        return { message: 'Funcionário atualizado com sucesso.' };
    } catch (erro) {
        console.error('Erro ao atualizar funcionário:', erro);
        throw erro;
    }
}

async function excluirCargo(idCargo) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        await conexao.execute('DELETE FROM permissao WHERE idCargo = ?', [idCargo]);
        await conexao.execute('DELETE FROM cargo WHERE idCargo = ?', [idCargo]);
        await conexao.commit();
        return { message: 'Cargo excluído com sucesso.' };
    } catch (erro) {
        await conexao.rollback();
        console.error('Erro ao excluir cargo:', erro);
        throw erro;
    } finally {
        conexao.release();
    }
}

async function excluirFuncionario(idFuncionario) {
    try {
        await db.execute('DELETE FROM preferencias_usuario WHERE idUsuario = ?', [idFuncionario]);
        const [resultado] = await db.execute(
            'DELETE FROM usuario WHERE idUsuario = ?',
            [idFuncionario]
        );
        return { message: 'Funcionário excluído com sucesso.' };
    } catch (erro) {
        console.error('Erro ao excluir funcionário:', erro);
        throw erro;
    }
}

async function criarCargo(idAgencia, { cargo, telas }) {
    const conexao = await db.getConnection();

    try {
        await conexao.beginTransaction();

        const [resultado] = await conexao.execute(
            'INSERT INTO cargo (cargo, idAgencia) VALUES (?, ?)',
            [cargo.trim(), idAgencia]
        );

        const idCargo = resultado.insertId;

        for (let i = 0; i < telas.length; i++) {
            const nomeTela = telas[i];
            const [telasEncontradas] = await conexao.execute(
                'SELECT idTela FROM tela WHERE tela = ? AND idTela <> 6',
                [nomeTela]
            );

            if (telasEncontradas.length === 0) {
                const erro = new Error(`Tela inválida: ${nomeTela}`);
                erro.statusCode = 400;
                throw erro;
            }

            await conexao.execute(
                'INSERT INTO permissao (idTela, idCargo) VALUES (?, ?)',
                [telasEncontradas[0].idTela, idCargo]
            );
        }

        await conexao.commit();
        return { message: 'Cargo e permissões criados com sucesso.' };
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

module.exports = {
    getfuncionarios,
    listarCargos,
    atualizarCargo,
    atualizarFuncionario,
    excluirFuncionario,
    excluirCargo,
    criarCargo
};