import { AppDataSource } from "./data-source";
import { Pareja } from "./entities/Pareja";
import { Usuario } from "./entities/Usuario";
import { hashPassword, verifyPassword } from "./auth";

const seedUsers = [
  {
    nombre: "Andrea",
    correo: "andrea@formymore.local",
    password: "Password123.",
  },
  {
    nombre: "Henry",
    correo: "henry@formymore.local",
    password: "Password123.",
  },
];

export async function seedAuthUsers() {
  const parejaRepository = AppDataSource.getRepository(Pareja);
  const usuarioRepository = AppDataSource.getRepository(Usuario);

  let pareja = await parejaRepository.findOne({ where: { nombre: "Andrea y Henry" } });
  if (!pareja) {
    pareja = parejaRepository.create({ nombre: "Andrea y Henry" });
    await parejaRepository.save(pareja);
  }

  for (const seedUser of seedUsers) {
    let usuario = await usuarioRepository.findOne({
      where: { correo: seedUser.correo },
    });

    if (!usuario) {
      usuario = usuarioRepository.create({
        parejaId: pareja.id,
        nombre: seedUser.nombre,
        correo: seedUser.correo,
        contrasenaHash: hashPassword(seedUser.password),
        saldoTokens: 0,
        superTokens: 0,
      });
      await usuarioRepository.save(usuario);
      continue;
    }

    usuario.parejaId = pareja.id;
    usuario.nombre = seedUser.nombre;
    if (!verifyPassword(seedUser.password, usuario.contrasenaHash)) {
      usuario.contrasenaHash = hashPassword(seedUser.password);
    }
    await usuarioRepository.save(usuario);
  }
}
