// ==================================================================================
// SISTEMA DE GESTIÓN ACADÉMICA UNIVERSITARIA - MONGODB
// Base de Datos NoSQL para Administración de Programas, Materias y Estudiantes
//
// Autor: Jonathan Vera Gómez
// Fecha: 6 Octubre 2025
// Descripción: Implementación completa de base de datos MongoDB para sistema académico
//              incluyendo validaciones de esquema, inserción de datos y optimización
// ==================================================================================

// ==================================================================================
// SECCIÓN 1: LIMPIEZA Y PREPARACIÓN DEL ENTORNO
// ==================================================================================

print('Iniciando limpieza de colecciones existentes...');
db.programas.drop();
db.materias.drop();
db.profesores.drop();
db.estudiantes.drop();
db.inscripciones.drop();
print('Colecciones eliminadas correctamente.');
print('');

// ==================================================================================
// SECCIÓN 2: DEFINICIÓN Y CREACIÓN DE COLECCIONES CON VALIDACIÓN DE ESQUEMAS
// ==================================================================================

print('Creando colecciones con validaciones JSON Schema...');
print('');

// ==================================================================================
// Colección: programas
// Descripción: Almacena información de programas académicos (pregrado, posgrado)
// Validaciones: Códigos únicos, rangos de semestres y créditos, niveles académicos
// ==================================================================================
db.createCollection('programas', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'codigo',
        'nombre',
        'facultad',
        'duracion_semestres',
        'creditos_totales',
      ],
      properties: {
        codigo: {
          bsonType: 'string',
          description: 'Código único del programa - campo requerido',
        },
        nombre: {
          bsonType: 'string',
          description:
            'Nombre completo del programa académico - campo requerido',
        },
        facultad: {
          bsonType: 'string',
          description:
            'Facultad a la que pertenece el programa - campo requerido',
        },
        duracion_semestres: {
          bsonType: 'int',
          minimum: 1,
          maximum: 12,
          description: 'Duración total del programa en semestres',
        },
        creditos_totales: {
          bsonType: 'int',
          minimum: 1,
          description:
            'Total de créditos académicos requeridos para graduación',
        },
        nivel: {
          bsonType: 'string',
          enum: ['Pregrado', 'Maestría', 'Doctorado', 'Técnico'],
          description: 'Nivel académico del programa',
        },
        requisitos_grado: {
          bsonType: 'object',
          properties: {
            promedio_minimo: {
              bsonType: 'double',
              minimum: 0.0,
              maximum: 5.0,
            },
            trabajo_grado: {
              bsonType: 'bool',
            },
            practica_profesional: {
              bsonType: 'bool',
            },
          },
        },
        plan_estudios: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['semestre', 'materias_sugeridas'],
            properties: {
              semestre: {
                bsonType: 'int',
                minimum: 1,
              },
              materias_sugeridas: {
                bsonType: 'array',
                items: { bsonType: 'objectId' },
              },
            },
          },
        },
        fecha_creacion: {
          bsonType: 'date',
          description: 'Fecha de creación del registro del programa',
        },
        activo: {
          bsonType: 'bool',
          description: 'Indica si el programa está actualmente activo',
        },
      },
    },
  },
});
print("Colección 'programas' creada con validaciones.");

// ==================================================================================
// Colección: materias
// Descripción: Catálogo de materias ofertadas por la universidad
// Validaciones: Códigos alfanuméricos, créditos limitados, prerequisitos
// ==================================================================================
db.createCollection('materias', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'creditos', 'tipo'],
      properties: {
        codigo: {
          bsonType: 'string',
          pattern: '^[A-Z]{3}[0-9]{3,4}$',
          description: 'Código de materia formato ABC1234 - campo requerido',
        },
        nombre: {
          bsonType: 'string',
          description: 'Nombre completo de la materia - campo requerido',
        },
        creditos: {
          bsonType: 'int',
          minimum: 1,
          maximum: 6,
          description: 'Número de créditos académicos (1-6)',
        },
        tipo: {
          bsonType: 'string',
          enum: ['Obligatoria', 'Electiva', 'Fundamental', 'Optativa'],
          description: 'Clasificación del tipo de materia - campo requerido',
        },
        horas_semanales: {
          bsonType: 'object',
          properties: {
            teoricas: { bsonType: 'int', minimum: 0 },
            practicas: { bsonType: 'int', minimum: 0 },
            laboratorio: { bsonType: 'int', minimum: 0 },
          },
        },
        prerequisitos: {
          bsonType: 'array',
          items: {
            bsonType: 'objectId',
          },
          description: 'Referencias a materias prerequisito',
        },
        correquisitos: {
          bsonType: 'array',
          items: {
            bsonType: 'objectId',
          },
          description: 'Referencias a materias correquisito',
        },
        programas_asociados: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['programa_id', 'programa_nombre'],
            properties: {
              programa_id: { bsonType: 'objectId' },
              programa_nombre: { bsonType: 'string' },
            },
          },
          description: 'Programas académicos en los que se oferta esta materia',
        },
        contenido_programatico: {
          bsonType: 'object',
          properties: {
            descripcion: { bsonType: 'string' },
            objetivos: {
              bsonType: 'array',
              items: { bsonType: 'string' },
            },
            temas: {
              bsonType: 'array',
              items: {
                bsonType: 'object',
                properties: {
                  unidad: { bsonType: 'int' },
                  titulo: { bsonType: 'string' },
                  subtemas: {
                    bsonType: 'array',
                    items: { bsonType: 'string' },
                  },
                },
              },
            },
            bibliografia: {
              bsonType: 'array',
              items: { bsonType: 'string' },
            },
          },
        },
        activa: {
          bsonType: 'bool',
          description: 'Indica si la materia está actualmente disponible',
        },
      },
    },
  },
});
print("Colección 'materias' creada con validaciones.");

// ==================================================================================
// Colección: profesores
// Descripción: Registro de docentes vinculados a la institución
// Validaciones: Emails válidos, tipos de vinculación, horarios estructurados
// ==================================================================================
db.createCollection('profesores', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'email', 'tipo_vinculacion'],
      properties: {
        codigo: {
          bsonType: 'string',
          description: 'Código único del profesor - campo requerido',
        },
        nombre: {
          bsonType: 'string',
          description: 'Nombre completo del profesor - campo requerido',
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'Email institucional válido - campo requerido',
        },
        tipo_vinculacion: {
          bsonType: 'string',
          enum: ['Planta', 'Cátedra', 'Ocasional', 'Visitante'],
          description: 'Tipo de vinculación laboral del profesor',
        },
        titulo_academico: {
          bsonType: 'string',
          enum: ['Licenciado', 'Especialista', 'Magister', 'Doctor'],
          description: 'Máximo título académico obtenido',
        },
        telefono: {
          bsonType: 'string',
          pattern: '^[0-9]{10}$',
        },
        especialidades: {
          bsonType: 'array',
          items: {
            bsonType: 'string',
          },
          description: 'Áreas de especialización del profesor',
        },
        materias_asignadas: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['materia_id', 'materia_nombre', 'periodo'],
            properties: {
              materia_id: { bsonType: 'objectId' },
              materia_nombre: { bsonType: 'string' },
              materia_codigo: { bsonType: 'string' },
              periodo: { bsonType: 'string' },
              grupo: { bsonType: 'string' },
            },
          },
          description: 'Historial de materias asignadas al profesor',
        },
        horarios: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            properties: {
              dia: {
                bsonType: 'string',
                enum: [
                  'Lunes',
                  'Martes',
                  'Miércoles',
                  'Jueves',
                  'Viernes',
                  'Sábado',
                ],
              },
              hora_inicio: {
                bsonType: 'string',
                pattern: '^([0-1][0-9]|2[0-3]):[0-5][0-9]$',
              },
              hora_fin: {
                bsonType: 'string',
                pattern: '^([0-1][0-9]|2[0-3]):[0-5][0-9]$',
              },
              aula: { bsonType: 'string' },
              materia_id: { bsonType: 'objectId' },
            },
          },
        },
        fecha_ingreso: {
          bsonType: 'date',
        },
        activo: {
          bsonType: 'bool',
          description: 'Indica si el profesor está actualmente vinculado',
        },
      },
    },
  },
});
print("Colección 'profesores' creada con validaciones.");

// ==================================================================================
// Colección: estudiantes
// Descripción: Registro completo de estudiantes matriculados
// Validaciones: Estados académicos, promedios, historial embebido
// ==================================================================================
db.createCollection('estudiantes', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'email', 'programa'],
      properties: {
        codigo: {
          bsonType: 'string',
          description: 'Código único del estudiante - campo requerido',
        },
        nombre: {
          bsonType: 'string',
          description: 'Nombre completo del estudiante - campo requerido',
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'Email institucional válido - campo requerido',
        },
        fecha_nacimiento: {
          bsonType: 'date',
        },
        telefono: {
          bsonType: 'string',
          pattern: '^[0-9]{10}$',
        },
        programa: {
          bsonType: 'object',
          required: ['id', 'nombre', 'codigo'],
          properties: {
            id: { bsonType: 'objectId' },
            nombre: { bsonType: 'string' },
            codigo: { bsonType: 'string' },
          },
          description: 'Programa académico al que pertenece - campo requerido',
        },
        semestre_actual: {
          bsonType: 'int',
          minimum: 1,
          maximum: 12,
        },
        estado_academico: {
          bsonType: 'string',
          enum: ['Activo', 'Inactivo', 'Graduado', 'Retirado', 'Suspendido'],
          description: 'Estado académico actual del estudiante',
        },
        promedio_acumulado: {
          bsonType: 'double',
          minimum: 0.0,
          maximum: 5.0,
        },
        creditos_aprobados: {
          bsonType: 'int',
          minimum: 0,
        },
        historial_academico: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['periodo', 'materias'],
            properties: {
              periodo: { bsonType: 'string' },
              promedio_periodo: {
                bsonType: 'double',
                minimum: 0.0,
                maximum: 5.0,
              },
              materias: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  required: [
                    'materia_id',
                    'materia_nombre',
                    'nota_final',
                    'estado',
                  ],
                  properties: {
                    materia_id: { bsonType: 'objectId' },
                    materia_nombre: { bsonType: 'string' },
                    materia_codigo: { bsonType: 'string' },
                    creditos: { bsonType: 'int' },
                    nota_final: {
                      bsonType: 'double',
                      minimum: 0.0,
                      maximum: 5.0,
                    },
                    estado: {
                      bsonType: 'string',
                      enum: ['Aprobado', 'Reprobado', 'Cursando', 'Retirado'],
                    },
                    profesor: { bsonType: 'string' },
                  },
                },
              },
            },
          },
          description: 'Historial completo de materias cursadas por periodo',
        },
        fecha_ingreso: {
          bsonType: 'date',
        },
        fecha_graduacion: {
          bsonType: 'date',
        },
      },
    },
  },
});
print("Colección 'estudiantes' creada con validaciones.");

// ==================================================================================
// Colección: inscripciones
// Descripción: Registro de inscripciones por periodo académico
// Validaciones: Periodos válidos, calificaciones en rango, estados de inscripción
// ==================================================================================
db.createCollection('inscripciones', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'periodo',
        'estudiante',
        'materia',
        'grupo',
        'fecha_inscripcion',
      ],
      properties: {
        periodo: {
          bsonType: 'string',
          pattern: '^[0-9]{4}-[1-2]$',
          description:
            'Período académico formato YYYY-1 o YYYY-2 - campo requerido',
        },
        estudiante: {
          bsonType: 'object',
          required: ['id', 'codigo', 'nombre', 'programa_id'],
          properties: {
            id: { bsonType: 'objectId' },
            codigo: { bsonType: 'string' },
            nombre: { bsonType: 'string' },
            programa_id: { bsonType: 'objectId' },
          },
          description: 'Información embebida del estudiante - campo requerido',
        },
        materia: {
          bsonType: 'object',
          required: ['id', 'codigo', 'nombre', 'creditos'],
          properties: {
            id: { bsonType: 'objectId' },
            codigo: { bsonType: 'string' },
            nombre: { bsonType: 'string' },
            creditos: { bsonType: 'int' },
          },
          description: 'Información embebida de la materia - campo requerido',
        },
        profesor: {
          bsonType: 'object',
          properties: {
            id: { bsonType: 'objectId' },
            codigo: { bsonType: 'string' },
            nombre: { bsonType: 'string' },
          },
        },
        grupo: {
          bsonType: 'string',
          description: 'Grupo o sección asignada - campo requerido',
        },
        horario: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            properties: {
              dia: {
                bsonType: 'string',
                enum: [
                  'Lunes',
                  'Martes',
                  'Miércoles',
                  'Jueves',
                  'Viernes',
                  'Sábado',
                ],
              },
              hora_inicio: { bsonType: 'string' },
              hora_fin: { bsonType: 'string' },
              aula: { bsonType: 'string' },
            },
          },
        },
        calificaciones: {
          bsonType: 'object',
          properties: {
            parciales: {
              bsonType: 'array',
              items: {
                bsonType: 'object',
                properties: {
                  numero: { bsonType: 'int', minimum: 1 },
                  nota: {
                    bsonType: 'double',
                    minimum: 0.0,
                    maximum: 5.0,
                  },
                  porcentaje: { bsonType: 'int', minimum: 0, maximum: 100 },
                  fecha: { bsonType: 'date' },
                },
              },
            },
            trabajos: {
              bsonType: 'array',
              items: {
                bsonType: 'object',
                properties: {
                  nombre: { bsonType: 'string' },
                  nota: {
                    bsonType: 'double',
                    minimum: 0.0,
                    maximum: 5.0,
                  },
                  porcentaje: { bsonType: 'int' },
                },
              },
            },
            asistencia: {
              bsonType: 'double',
              minimum: 0.0,
              maximum: 100.0,
            },
            nota_final: {
              bsonType: 'double',
              minimum: 0.0,
              maximum: 5.0,
            },
          },
        },
        estado: {
          bsonType: 'string',
          enum: ['Inscrito', 'Cursando', 'Aprobado', 'Reprobado', 'Retirado'],
          description: 'Estado actual de la inscripción',
        },
        fecha_inscripcion: {
          bsonType: 'date',
          description: 'Fecha de inscripción del estudiante - campo requerido',
        },
        fecha_retiro: {
          bsonType: 'date',
        },
      },
    },
  },
});
print("Colección 'inscripciones' creada con validaciones.");
print('');

// ==================================================================================
// SECCIÓN 3: CREACIÓN DE ÍNDICES PARA OPTIMIZACIÓN DE CONSULTAS
// ==================================================================================

print('Creando índices para optimización de consultas...');
print('');

// Índices para colección estudiantes
db.estudiantes.createIndex({ codigo: 1 }, { unique: true });
db.estudiantes.createIndex({ email: 1 }, { unique: true });
db.estudiantes.createIndex({ 'programa.id': 1 });
db.estudiantes.createIndex({ estado_academico: 1 });

// Índices para colección profesores
db.profesores.createIndex({ codigo: 1 }, { unique: true });
db.profesores.createIndex({ email: 1 }, { unique: true });
db.profesores.createIndex({ 'materias_asignadas.materia_id': 1 });

// Índices para colección materias
db.materias.createIndex({ codigo: 1 }, { unique: true });
db.materias.createIndex({ 'programas_asociados.programa_id': 1 });

// Índices para colección programas
db.programas.createIndex({ codigo: 1 }, { unique: true });

// Índices compuestos para colección inscripciones
db.inscripciones.createIndex({ periodo: 1, 'estudiante.id': 1 });
db.inscripciones.createIndex({ periodo: 1, 'materia.id': 1, grupo: 1 });
db.inscripciones.createIndex({ 'estudiante.id': 1, estado: 1 });

print('Índices creados correctamente.');
print('');
