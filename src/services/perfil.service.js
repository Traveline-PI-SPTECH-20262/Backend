const db = require('../database/db');


async function getPerfil(id,idAgencia) {
    const resultado = await db.execute('SELECT u.*, c.cargo FROM usuario u JOIN cargo c ON c.idCargo = u.idCargo WHERE u.idusuario = ?', [id]);
    const resultadoRelatorio = await db.execute('SELECT * FROM relatorio WHERE usuario_idusuario = ?', [id]);
    const resultadoAgencia = await db.execute('SELECT * FROM agencia WHERE idAgencia = ?',[idAgencia] )
    const resultadoPlanilha = await db.execute('SELECT * FROM planilha WHERE agencia_idAgencia = ?',[idAgencia] )
    return {
        usuario: resultado[0][0],
        relatorio: resultadoRelatorio[0],
        agencia: resultadoAgencia[0][0],
        planilha: resultadoPlanilha[0]
    };
}

async function editarPerfil(idusuario, nome, email) {
    const [verificacaoEmail] = await db.execute('SELECT * FROM usuario WHERE email = ? AND idusuario != ?', [email, idusuario]);
    if (verificacaoEmail.length > 0) {
        throw new Error('E-mail já cadastrado!');
    }

    const [resultado] = await db.execute(
        'UPDATE usuario SET nome = ?, email = ? WHERE idusuario = ?',
        [nome, email, idusuario]
    );

    return resultado;
}

async function deletarPerfil(idusuario) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        await conexao.execute('DELETE FROM preferencias_usuario WHERE idUsuario = ?', [idusuario]);
        await conexao.execute('DELETE FROM relatorio WHERE usuario_idusuario = ?', [idusuario]);
        const [resultado] = await conexao.execute('DELETE FROM usuario WHERE idusuario = ?', [idusuario]);
        await conexao.commit();
        return resultado;
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

async function getPreferencias(idusuario) {
    await db.execute(
        'INSERT IGNORE INTO preferencias_usuario (idUsuario) SELECT idusuario FROM usuario WHERE idusuario = ?',
        [idusuario]
    );
    const [resultado] = await db.execute('SELECT * FROM preferencias_usuario WHERE idUsuario = ?', [idusuario]);
    return resultado[0];
}

async function salvarPreferencias(idusuario, dados) {
    const campos = ['temaClaro', 'evolucaoDemanda', 'mercadosDestaque','participacaoMercados','sazonalidadeTuristica', 'preferenciaTransporte', 'distribuicaoGeografica'];
    const valores = [];
    for (const campo of campos) {
        valores.push(Number(dados[campo]));
    }
    const [resultado] = await db.execute(
        `INSERT INTO preferencias_usuario (idUsuario, temaClaro, evolucaoDemanda, mercadosDestaque, participacaoMercados, sazonalidadeTuristica, preferenciaTransporte, distribuicaoGeografica)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE temaClaro = ?, evolucaoDemanda = ?, mercadosDestaque = ?, participacaoMercados = ?, sazonalidadeTuristica = ?, preferenciaTransporte = ?, distribuicaoGeografica = ?`, 
        [idusuario].concat(valores, valores)
    );
    
    return resultado;
}

async function getPermissoes(idCargo) {
    const [resultado] = await db.execute(`SELECT c.idCargo, c.cargo, GROUP_CONCAT(t.tela SEPARATOR ', ') AS telas FROM cargo AS c LEFT JOIN permissao AS p ON p.idCargo = c.idCargo JOIN tela AS t ON p.idTela = t.idTela WHERE c.idCargo = ? GROUP BY c.idCargo, c.cargo, c.criado_em ORDER BY c.idCargo`, [idCargo]);
    return resultado;
}

async function salvarNotificacoes(idUsuario, notificacoesAtivas) {
    const preferencias = await getPreferencias(idUsuario);
    if (!preferencias) return null;

    const [resultado] = await db.execute(
        'UPDATE preferencias_usuario SET receberEmail = ? WHERE idUsuario = ?',
        [Number(notificacoesAtivas), idUsuario]
    );
    return resultado;
}

module.exports = { getPerfil, editarPerfil, deletarPerfil, getPreferencias, salvarPreferencias, getPermissoes, salvarNotificacoes };
