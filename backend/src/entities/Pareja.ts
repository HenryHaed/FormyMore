import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";
import { ConfiguracionHabitacion } from "./ConfiguracionHabitacion";
import { ObjetoHabitacion } from "./ObjetoHabitacion";
import { Tarea } from "./Tarea";
import { AlbumFoto } from "./AlbumFoto";
import { Playlist } from "./Playlist";
import { JuegoDinamica } from "./JuegoDinamica";
import { CitaSalida } from "./CitaSalida";
import { NotaCompartida } from "./NotaCompartida";

@Entity("parejas")
export class Pareja {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255 })
  nombre!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @OneToMany(() => Usuario, (usuario) => usuario.pareja)
  usuarios!: Usuario[];

  @OneToOne(() => ConfiguracionHabitacion, (config) => config.pareja)
  configuracionHabitacion!: ConfiguracionHabitacion;

  @OneToMany(() => ObjetoHabitacion, (objeto) => objeto.pareja)
  objetosHabitacion!: ObjetoHabitacion[];

  @OneToMany(() => Tarea, (tarea) => tarea.pareja)
  tareas!: Tarea[];

  @OneToMany(() => AlbumFoto, (album) => album.pareja)
  albumes!: AlbumFoto[];

  @OneToMany(() => Playlist, (playlist) => playlist.pareja)
  playlists!: Playlist[];

  @OneToMany(() => JuegoDinamica, (juego) => juego.pareja)
  juegos!: JuegoDinamica[];

  @OneToMany(() => CitaSalida, (cita) => cita.pareja)
  citas!: CitaSalida[];

  @OneToMany(() => NotaCompartida, (nota) => nota.pareja)
  notasCompartidas!: NotaCompartida[];
}
