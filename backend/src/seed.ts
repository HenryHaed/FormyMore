import { ILike, Like } from "typeorm";
import { AppDataSource } from "./data-source";
import { Pareja } from "./entities/Pareja";
import { Usuario } from "./entities/Usuario";
import { Playlist } from "./entities/Playlist";
import { CitaSalida } from "./entities/CitaSalida";
import { applyPassword, verifyPassword } from "./auth";

const seedUsers = [
  {
    nombre: "Andrea",
    correo: process.env.ANDREA_EMAIL || "camythor2025@gmail.com",
    password: "Password123.",
  },
  {
    nombre: "Henry",
    correo: process.env.HENRY_EMAIL || "aguila.adartse5@gmail.com",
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
      where: { nombre: ILike(seedUser.nombre) },
    });
    if (!usuario) {
      usuario = await usuarioRepository.findOne({
        where: { correo: ILike(seedUser.correo) },
      });
    }

    if (!usuario) {
      usuario = usuarioRepository.create({
        parejaId: pareja.id,
        nombre: seedUser.nombre,
        correo: seedUser.correo,
        saldoTokens: 0,
        superTokens: 0,
      });
      applyPassword(usuario, seedUser.password);
      await usuarioRepository.save(usuario);
      continue;
    }

    usuario.parejaId = pareja.id;
    usuario.nombre = seedUser.nombre;
    usuario.correo = seedUser.correo;
    if (
      !verifyPassword(seedUser.password, usuario.contrasenaHash) ||
      !usuario.contrasenaVault
    ) {
      applyPassword(usuario, seedUser.password);
    }
    await usuarioRepository.save(usuario);
  }

  // Quitar datos de prueba que no llevan a nada
  await AppDataSource.getRepository(Playlist).delete({
    urlYoutubeMusic: Like("%list=PLtest%"),
  });
  await AppDataSource.getRepository(CitaSalida).delete({
    titulo: "Pizzeria Luna",
  });
}
