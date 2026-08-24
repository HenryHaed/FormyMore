import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { AlbumFoto } from "./AlbumFoto";
import { Usuario } from "./Usuario";

@Entity("fotos")
export class Foto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "album_id", type: "int" })
  albumId!: number;

  @ManyToOne(() => AlbumFoto, (album) => album.fotos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "album_id" })
  album!: AlbumFoto;

  @Column({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.fotos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "usuario_id" })
  usuario!: Usuario;

  @Column({ name: "url_imagen", type: "varchar", length: 500 })
  urlImagen!: string;

  @Column({ name: "pie_de_foto", type: "varchar", length: 500, nullable: true })
  pieDeFoto!: string | null;

  @CreateDateColumn({ name: "subido_en", type: "timestamp" })
  subidoEn!: Date;
}
