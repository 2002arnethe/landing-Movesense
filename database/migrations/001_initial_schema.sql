-- ============================================================
-- Movesense — Esquema Inicial PostgreSQL
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enum Types ───────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('paciente', 'fisioterapeuta', 'admin');
CREATE TYPE session_status AS ENUM ('programada', 'en_curso', 'completada', 'cancelada');
CREATE TYPE exercise_category AS ENUM ('miembro_superior', 'miembro_inferior', 'columna', 'equilibrio', 'respiratorio');
CREATE TYPE posture_quality AS ENUM ('excelente', 'buena', 'regular', 'deficiente');

-- ── Tabla: usuarios ──────────────────────────────────────────
CREATE TABLE usuarios (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol           user_role NOT NULL,
    nombre        VARCHAR(100) NOT NULL,
    apellido      VARCHAR(100) NOT NULL,
    telefono      VARCHAR(20),
    foto_url      TEXT,
    activo        BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: perfiles_paciente ─────────────────────────────────
CREATE TABLE perfiles_paciente (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id        UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    fecha_nacimiento  DATE,
    diagnostico       TEXT,
    condicion_medica  TEXT,
    objetivo_terapia  TEXT,
    nivel_dolor       SMALLINT CHECK (nivel_dolor BETWEEN 0 AND 10),
    creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: perfiles_terapeuta ────────────────────────────────
CREATE TABLE perfiles_terapeuta (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id          UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    numero_colegiatura  VARCHAR(50) UNIQUE,
    especialidad        VARCHAR(150),
    anos_experiencia    SMALLINT,
    institucion         VARCHAR(200),
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: relacion_terapeuta_paciente ───────────────────────
CREATE TABLE relacion_terapeuta_paciente (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    terapeuta_id    UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    paciente_id     UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_inicio    DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_fin       DATE,
    notas           TEXT,
    UNIQUE (terapeuta_id, paciente_id)
);

-- ── Tabla: ejercicios ────────────────────────────────────────
CREATE TABLE ejercicios (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre              VARCHAR(200) NOT NULL,
    descripcion         TEXT,
    categoria           exercise_category NOT NULL,
    grupo_muscular      VARCHAR(100),
    duracion_segundos   INTEGER NOT NULL DEFAULT 30,
    repeticiones        SMALLINT,
    series              SMALLINT DEFAULT 3,
    nivel_dificultad    SMALLINT CHECK (nivel_dificultad BETWEEN 1 AND 5),
    video_url           TEXT,
    imagen_url          TEXT,
    puntos_clave_json   JSONB,          -- keypoints MediaPipe a monitorear
    angulos_objetivo    JSONB,          -- {"codo_derecho": {"min": 80, "max": 160}}
    instrucciones_ia    JSONB,          -- configuración del motor de visión
    creado_por          UUID REFERENCES usuarios(id),
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: rutinas ───────────────────────────────────────────
CREATE TABLE rutinas (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre          VARCHAR(200) NOT NULL,
    descripcion     TEXT,
    es_publica      BOOLEAN NOT NULL DEFAULT FALSE,
    terapeuta_id    UUID REFERENCES usuarios(id),   -- NULL = rutina de biblioteca
    paciente_id     UUID REFERENCES usuarios(id),   -- NULL = rutina de biblioteca
    duracion_total  INTEGER,                        -- minutos estimados
    frecuencia_semana SMALLINT DEFAULT 3,
    fecha_inicio    DATE,
    fecha_fin       DATE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: rutina_ejercicios (tabla pivote ordenada) ─────────
CREATE TABLE rutina_ejercicios (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rutina_id       UUID NOT NULL REFERENCES rutinas(id) ON DELETE CASCADE,
    ejercicio_id    UUID NOT NULL REFERENCES ejercicios(id) ON DELETE CASCADE,
    orden           SMALLINT NOT NULL DEFAULT 1,
    repeticiones    SMALLINT,           -- override del ejercicio base
    series          SMALLINT,
    descanso_seg    INTEGER DEFAULT 30,
    notas_terapeuta TEXT
);

-- ── Tabla: citas ─────────────────────────────────────────────
CREATE TABLE citas (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    terapeuta_id    UUID NOT NULL REFERENCES usuarios(id),
    paciente_id     UUID NOT NULL REFERENCES usuarios(id),
    fecha_hora      TIMESTAMPTZ NOT NULL,
    duracion_min    SMALLINT NOT NULL DEFAULT 45,
    estado          session_status NOT NULL DEFAULT 'programada',
    tipo            VARCHAR(50) DEFAULT 'sincronica',  -- sincronica | asincronica
    link_videollamada TEXT,
    notas_previas   TEXT,
    notas_post      TEXT,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: sesiones_ejercicio ─────────────────────────────────
-- Registro de cada vez que un paciente ejecuta una rutina o ejercicio
CREATE TABLE sesiones_ejercicio (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    paciente_id         UUID NOT NULL REFERENCES usuarios(id),
    rutina_id           UUID REFERENCES rutinas(id),
    ejercicio_id        UUID REFERENCES ejercicios(id),
    cita_id             UUID REFERENCES citas(id),
    inicio_en           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fin_en              TIMESTAMPTZ,
    duracion_real_seg   INTEGER,
    completado          BOOLEAN NOT NULL DEFAULT FALSE,
    porcentaje_completado NUMERIC(5,2) DEFAULT 0,
    nivel_dolor_post    SMALLINT CHECK (nivel_dolor_post BETWEEN 0 AND 10),
    notas_paciente      TEXT
);

-- ── Tabla: metricas_vision ────────────────────────────────────
-- Corazón del sistema: almacena los datos brutos de MediaPipe por frame
CREATE TABLE metricas_vision (
    id                  BIGSERIAL PRIMARY KEY,
    sesion_id           UUID NOT NULL REFERENCES sesiones_ejercicio(id) ON DELETE CASCADE,
    timestamp_ms        BIGINT NOT NULL,            -- milisegundos desde inicio sesión
    frame_numero        INTEGER,

    -- Ángulos articulares (grados)
    angulo_codo_der     NUMERIC(6,2),
    angulo_codo_izq     NUMERIC(6,2),
    angulo_hombro_der   NUMERIC(6,2),
    angulo_hombro_izq   NUMERIC(6,2),
    angulo_rodilla_der  NUMERIC(6,2),
    angulo_rodilla_izq  NUMERIC(6,2),
    angulo_cadera_der   NUMERIC(6,2),
    angulo_cadera_izq   NUMERIC(6,2),
    angulo_tobillo_der  NUMERIC(6,2),
    angulo_tobillo_izq  NUMERIC(6,2),
    angulo_columna      NUMERIC(6,2),
    angulo_cuello       NUMERIC(6,2),

    -- Métricas de postura globales
    calidad_postura     posture_quality,
    score_postura       NUMERIC(5,2),               -- 0-100
    simetria_corporal   NUMERIC(5,2),               -- % 0-100
    estabilidad_core    NUMERIC(5,2),

    -- Keypoints raw (33 puntos MediaPipe) en JSON por eficiencia
    keypoints_json      JSONB,

    -- Validación del movimiento
    movimiento_correcto BOOLEAN,
    confianza_deteccion NUMERIC(4,3),               -- 0.000-1.000
    retroalimentacion   TEXT                        -- mensaje IA en tiempo real
);

-- ── Tabla: resumen_sesion ─────────────────────────────────────
-- Agregados calculados al finalizar una sesión (evita recalcular siempre)
CREATE TABLE resumen_sesion (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sesion_id               UUID NOT NULL UNIQUE REFERENCES sesiones_ejercicio(id) ON DELETE CASCADE,
    rom_maximo_json         JSONB,          -- {"codo_der": 145.2, "hombro_der": 78.5}
    rom_promedio_json       JSONB,
    rom_minimo_json         JSONB,
    score_postura_promedio  NUMERIC(5,2),
    score_postura_max       NUMERIC(5,2),
    total_repeticiones      SMALLINT,
    repeticiones_correctas  SMALLINT,
    efectividad_pct         NUMERIC(5,2),   -- repeticiones_correctas / total * 100
    tiempo_postura_correcta INTEGER,        -- segundos con postura correcta
    alertas_generadas       SMALLINT DEFAULT 0,
    video_resumen_url       TEXT,
    calculado_en            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: alertas_inactividad ────────────────────────────────
CREATE TABLE alertas_inactividad (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    paciente_id     UUID NOT NULL REFERENCES usuarios(id),
    terapeuta_id    UUID REFERENCES usuarios(id),
    tipo            VARCHAR(50) NOT NULL,    -- 'inactividad_3dias', 'dolor_alto', etc.
    mensaje         TEXT,
    resuelta        BOOLEAN DEFAULT FALSE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla: refresh_tokens ─────────────────────────────────────
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL UNIQUE,
    expira_en   TIMESTAMPTZ NOT NULL,
    revocado    BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX idx_metricas_sesion ON metricas_vision(sesion_id);
CREATE INDEX idx_metricas_timestamp ON metricas_vision(sesion_id, timestamp_ms);
CREATE INDEX idx_sesiones_paciente ON sesiones_ejercicio(paciente_id, inicio_en DESC);
CREATE INDEX idx_sesiones_rutina ON sesiones_ejercicio(rutina_id);
CREATE INDEX idx_citas_paciente ON citas(paciente_id, fecha_hora);
CREATE INDEX idx_citas_terapeuta ON citas(terapeuta_id, fecha_hora);
CREATE INDEX idx_relacion_tp ON relacion_terapeuta_paciente(terapeuta_id) WHERE activo = TRUE;
CREATE INDEX idx_rutinas_paciente ON rutinas(paciente_id) WHERE paciente_id IS NOT NULL;
CREATE INDEX idx_alertas_terapeuta ON alertas_inactividad(terapeuta_id) WHERE resuelta = FALSE;

-- ── Trigger: updated_at automático ───────────────────────────
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp_usuarios
BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_rutinas
BEFORE UPDATE ON rutinas
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
