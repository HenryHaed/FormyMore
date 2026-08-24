import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Pareja } from "./Pareja";
import { Usuario } from "./Usuario";

@Entity("playlists")
export class Playlist {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.playlists, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "creador_id", type: "int" })
  creadorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.playlistsCreadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "creador_id" })
  creador!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ name: "url_youtube_music", type: "varchar", length: 500 })
  urlYoutubeMusic!: string;

  @Column({ type: "varchar", length: 100 })
  categoria!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
