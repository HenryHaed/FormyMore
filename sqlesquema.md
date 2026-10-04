Project AppParejaHabitacionPersonalizable {
  database_type: 'PostgreSQL'
  Note: 'Base de datos para la app web con lienzo interactivo, drag-and-drop de objetos y dinámicas de pareja'
}

// ==========================================
// 1. USUARIOS, HABITACIÓN Y DRAG & DROP DE OBJETOS
// ==========================================

Table parejas {
  id int [pk, increment]
  nombre varchar [note: 'Ej. Nombre de la pareja o apodo']
  creado_en timestamp
}

Table usuarios {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  nombre varchar
  correo varchar
  contrasena_hash varchar
  saldo_tokens int [default: 0, note: 'Saldo actual de tokens']
  super_tokens int [default: 0, note: 'Tokens especiales obtenidos al convertir tokens acumulados']
  creado_en timestamp
}

Table configuracion_habitacion {
  id int [pk, increment]
  pareja_id int [ref: - parejas.id, note: 'Relación 1 a 1. Configuración del lienzo de la pareja']
  url_imagen_fondo varchar [null, note: 'URL de la imagen de fondo/cuarto subida por los usuarios']
  estilo_cuarto varchar [default: 'retro_cyberpunk']
  modo_acuario_tiempo_espera int [default: 300, note: 'Segundos antes de activar pantalla de descanso']
  musica_ambiente_activa boolean [default: true]
  ancho_referencia int [default: 1920, note: 'Ancho base del lienzo para calcular porcentajes de arrastre']
  alto_referencia int [default: 1080, note: 'Alto base del lienzo para calcular porcentajes de arrastre']
  actualizado_en timestamp
}

Table catalogo_objetos {
  id int [pk, increment]
  nombre varchar [note: 'Ej. Carta, Moneda, Guitarra, Cámara, Pizza']
  url_imagen_defecto varchar [note: 'Imagen del objeto en pixel art por defecto']
  tipo_accion_defecto varchar [note: 'chat, tokens, tareas, fotos, album, musica, juegos, citas, ajustes, salir, acuario']
  descripcion varchar [null]
}

Table objetos_habitacion {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id, note: 'Instancia de objeto colocada en la habitación']
  objeto_catalogo_id int [ref: > catalogo_objetos.id, null, note: 'Opcional si proviene del catálogo predefinido']
  url_imagen_objeto varchar [note: 'URL de la imagen del objeto (personalizada o del catálogo)']
  tipo_accion varchar [note: 'Acción que ejecuta al hacer clic (ej. abrir_chat, ver_tokens, abrir_tareas)']
  etiqueta_dinamica varchar [null, note: 'Texto opcional o contador que se renderiza sobre el objeto']
  posicion_x float [note: 'Coordenada X (en porcentaje % o píxeles guardados tras arrastrar)']
  posicion_y float [note: 'Coordenada Y (en porcentaje % o píxeles guardados tras arrastrar)']
  z_index int [default: 1, note: 'Capa/profundidad para orden de superposición entre objetos']
  escala float [default: 1.0, note: 'Escalado/tamaño relativo del objeto']
  rotacion float [default: 0.0, note: 'Ángulo de rotación en grados (0 a 360)']
  visible boolean [default: true]
  creado_en timestamp
  actualizado_en timestamp
}

// ==========================================
// 2. ECONOMÍA DE TOKENS Y PETICIONES SECRETAS (MONEDA)
// ==========================================

Table transacciones_tokens {
  id int [pk, increment]
  emisor_id int [ref: > usuarios.id, note: 'Quien gasta/entrega tokens (o el sistema)']
  receptor_id int [ref: > usuarios.id, note: 'Quien recibe el token']
  cantidad int [note: 'Cantidad de tokens']
  tipo_transaccion varchar [note: 'Ej. regalo, desbloqueo_peticion, premio_juego, tarea_cumplida']
  descripcion varchar [note: 'Mensaje o razón de la transacción']
  creado_en timestamp
}

Table peticiones_secretas {
  id int [pk, increment]
  creador_id int [ref: > usuarios.id]
  destinatario_id int [ref: > usuarios.id]
  titulo varchar [note: 'Pista visible sobre el objeto de la petición']
  contenido_oculto text [note: 'Desbloqueable pagando tokens']
  costo_tokens int [default: 1]
  esta_desbloqueado boolean [default: false]
  creado_en timestamp
  desbloqueado_en timestamp [null]
}

// ==========================================
// 3. MENSAJES Y PREGUNTAS (CARTA / SOBRE)
// ==========================================

Table mensajes_chat {
  id int [pk, increment]
  emisor_id int [ref: > usuarios.id]
  receptor_id int [ref: > usuarios.id]
  contenido text
  leido boolean [default: false]
  creado_en timestamp
}

Table preguntas {
  id int [pk, increment]
  emisor_id int [ref: > usuarios.id]
  receptor_id int [ref: > usuarios.id]
  texto_pregunta text
  texto_respuesta text [null]
  estado varchar [default: 'pendiente', note: 'pendiente, respondida']
  creado_en timestamp
  respondido_en timestamp [null]
}

// ==========================================
// 4. TAREAS Y PENDIENTES (TABLERO DE CORCHO)
// ==========================================

Table tareas {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  creador_id int [ref: > usuarios.id]
  asignado_a_id int [ref: > usuarios.id]
  titulo varchar
  descripcion text [null]
  recompensa_tokens int [default: 0, note: 'Tokens que gana al completar la tarea']
  completada boolean [default: false]
  creado_en timestamp
  completado_en timestamp [null]
}

// ==========================================
// 5. MULTIMEDIA Y ÁLBUMES (CÁMARA Y CARPETAS)
// ==========================================

Table solicitudes_multimedia {
  id int [pk, increment]
  solicitante_id int [ref: > usuarios.id]
  asignado_id int [ref: > usuarios.id]
  descripcion varchar [note: 'Ej. Foto del atuendo de hoy']
  recompensa_tokens int [default: 1]
  estado varchar [default: 'pendiente', note: 'pendiente, cumplida, rechazada']
  url_multimedia varchar [null]
  creado_en timestamp
  cumplido_en timestamp [null]
}

Table albumes_fotos {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  titulo varchar
  es_privado boolean [default: false, note: 'Si es un álbum personal o compartido']
  creado_en timestamp
}

Table fotos {
  id int [pk, increment]
  album_id int [ref: > albumes_fotos.id]
  usuario_id int [ref: > usuarios.id]
  url_imagen varchar
  pie_de_foto varchar [null]
  subido_en timestamp
}

// ==========================================
// 6. MÚSICA Y PLAYLISTS (GUITARRA Y BATERÍA)
// ==========================================

Table playlists {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  creador_id int [ref: > usuarios.id]
  titulo varchar
  url_youtube_music varchar [note: 'Enlace directo a la lista en YouTube Music']
  categoria varchar [note: 'Ej. Para cocinar, Citas, Viajes, Chill']
  creado_en timestamp
}

// ==========================================
// 7. JUEGOS Y DINÁMICAS (MANDO DE CONSOLA)
// ==========================================

Table juegos_dinamicas {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  creador_id int [ref: > usuarios.id, null]
  destinatario_id int [ref: > usuarios.id]
  titulo varchar
  descripcion text
  tipo_juego varchar [note: 'trivia, reto, ruleta, adivinanza']
  recompensa_tokens int [default: 1]
  estado varchar [default: 'activo', note: 'activo, completado, fallado']
  respuesta_o_evidencia text [null]
  creado_en timestamp
  completado_en timestamp [null]
}

Table historial_juegos {
  id int [pk, increment]
  juego_id int [ref: > juegos_dinamicas.id]
  jugador_id int [ref: > usuarios.id]
  exito boolean
  tokens_ganados int [default: 0]
  detalles_partida text [null]
  jugado_en timestamp
}

// ==========================================
// 8. CITAS, SALIDAS Y ANTOJOS (CAJA DE PIZZA)
// ==========================================

Table citas_salidas {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  proponente_id int [ref: > usuarios.id]
  titulo varchar [note: 'Ej. Noche de sushi y cine']
  descripcion text [null]
  fecha_propuesta timestamp [null]
  costo_tokens int [default: 0]
  estado varchar [default: 'propuesta', note: 'propuesta, aceptada, completada, cancelada']
  creado_en timestamp
}

// ==========================================
// 9. BLOCS DE NOTAS (ESCRITORIO / PERSONAL)
// ==========================================

Table notas_privadas {
  id int [pk, increment]
  usuario_id int [ref: > usuarios.id]
  titulo varchar
  contenido text
  creado_en timestamp
  actualizado_en timestamp
}

Table notas_compartidas {
  id int [pk, increment]
  pareja_id int [ref: > parejas.id]
  autor_id int [ref: > usuarios.id]
  titulo varchar
  contenido text
  creado_en timestamp
  actualizado_en timestamp
}
