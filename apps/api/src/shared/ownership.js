export const owner = req => ({ id_usuario_admin: req.user.id_usuario });
export const ownedPortador = req => ({ carteira: owner(req) });
export const ownedLancamento = req => ({ portador: ownedPortador(req) });
