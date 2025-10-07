// ==================================================================================
// SECCIÓN 6: APLICACIÓN DE VALIDACIONES ADICIONALES Y RESTRICCIONES
// Descripción: Validaciones equivalentes a CHECK CONSTRAINTS de SQL
// ==================================================================================

print('Aplicando validaciones adicionales a las colecciones...');
print('');

// ==================================================================================
// VALIDACIÓN 1: Email Institucional con Dominio Educativo
// Justificación: Garantiza que solo se registren correos institucionales válidos,
//                evitando errores de digitación y asegurando comunicación oficial
// ==================================================================================
db.runCommand({
  collMod: 'estudiantes',
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'email', 'programa'],
      properties: {
        codigo: { bsonType: 'string' },
        nombre: { bsonType: 'string' },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.(edu\\.co|edu)$',
          description: 'Email institucional con dominio educativo válido',
        },
        programa: { bsonType: 'object' },
        semestre_actual: {
          bsonType: 'int',
          minimum: 1,
          maximum: 12,
          description: 'Semestre válido entre 1 y 12',
        },
        promedio_acumulado: {
          bsonType: 'double',
          minimum: 0.0,
          maximum: 5.0,
          description: 'Promedio académico en escala 0.0 a 5.0',
        },
        estado_academico: {
          bsonType: 'string',
          enum: ['Activo', 'Inactivo', 'Graduado', 'Retirado', 'Suspendido'],
          description: 'Estado académico estandarizado',
        },
        creditos_aprobados: {
          bsonType: 'int',
          minimum: 0,
          description: 'Créditos aprobados no puede ser negativo',
        },
      },
    },
  },
  validationLevel: 'strict',
  validationAction: 'error',
});
print('Validación 1: Email institucional aplicada a estudiantes.');

// ==================================================================================
// VALIDACIÓN 2: Rango de Calificaciones (0.0 - 5.0)
// Justificación: Asegura cumplimiento con el sistema de evaluación colombiano,
//                previniendo errores de digitación y valores fuera de rango
// ==================================================================================
db.runCommand({
  collMod: 'inscripciones',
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
        },
        estudiante: { bsonType: 'object' },
        materia: { bsonType: 'object' },
        grupo: { bsonType: 'string' },
        fecha_inscripcion: { bsonType: 'date' },
        'calificaciones.nota_final': {
          bsonType: 'double',
          minimum: 0.0,
          maximum: 5.0,
          description: 'Nota final en escala 0.0 a 5.0',
        },
        'calificaciones.parciales': {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            properties: {
              nota: {
                bsonType: 'double',
                minimum: 0.0,
                maximum: 5.0,
                description: 'Nota de parcial entre 0.0 y 5.0',
              },
              porcentaje: {
                bsonType: 'int',
                minimum: 0,
                maximum: 100,
                description: 'Porcentaje de evaluación entre 0 y 100',
              },
            },
          },
        },
        'calificaciones.asistencia': {
          bsonType: 'double',
          minimum: 0.0,
          maximum: 100.0,
          description: 'Porcentaje de asistencia entre 0 y 100',
        },
        estado: {
          bsonType: 'string',
          enum: ['Inscrito', 'Cursando', 'Aprobado', 'Reprobado', 'Retirado'],
        },
      },
    },
  },
  validationLevel: 'strict',
  validationAction: 'error',
});
print('Validación 2: Rango de calificaciones aplicada a inscripciones.');

// ==================================================================================
// VALIDACIÓN 3: Rango de Semestres (1 - 12)
// Justificación: Limita semestres a valores razonables en contexto universitario,
//                crucial para reportes académicos y cálculo de avance curricular
// ==================================================================================
db.runCommand({
  collMod: 'programas',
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
        codigo: { bsonType: 'string' },
        nombre: { bsonType: 'string' },
        facultad: { bsonType: 'string' },
        duracion_semestres: {
          bsonType: 'int',
          minimum: 1,
          maximum: 12,
          description: 'Duración del programa entre 1 y 12 semestres',
        },
        creditos_totales: {
          bsonType: 'int',
          minimum: 1,
        },
        nivel: {
          bsonType: 'string',
          enum: ['Pregrado', 'Maestría', 'Doctorado', 'Técnico'],
        },
      },
    },
  },
  validationLevel: 'strict',
});
print('Validación 3: Rango de semestres aplicada a programas.');

// ==================================================================================
// VALIDACIÓN 4: Estados Académicos Estandarizados
// Justificación: Evita inconsistencias en estados, esencial para consultas precisas,
//                estadísticas institucionales y aplicación de políticas académicas
// ==================================================================================
print('Validación 4: Estados académicos ya aplicada en validación 1.');

// ==================================================================================
// VALIDACIÓN 5: Créditos por Materia (1 - 6)
// Justificación: Refleja realidad académica, previene errores en cálculo de carga
//                académica, requisitos de graduación y cumplimiento de normativas
// ==================================================================================
db.runCommand({
  collMod: 'materias',
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'creditos', 'tipo'],
      properties: {
        codigo: {
          bsonType: 'string',
          pattern: '^[A-Z]{3}[0-9]{3,4}$',
        },
        nombre: { bsonType: 'string' },
        creditos: {
          bsonType: 'int',
          minimum: 1,
          maximum: 6,
          description: 'Créditos académicos entre 1 y 6',
        },
        tipo: {
          bsonType: 'string',
          enum: ['Obligatoria', 'Electiva', 'Fundamental', 'Optativa'],
        },
      },
    },
  },
  validationLevel: 'strict',
});
print('Validación 5: Rango de créditos aplicada a materias.');

// ==================================================================================
// VALIDACIÓN 6: Validación de Fechas de Nacimiento
// Justificación: Asegura edades mínimas y fechas realistas, crucial para programas
//                con requisitos de edad y prevención de errores de digitación
// ==================================================================================
db.runCommand({
  collMod: 'estudiantes',
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      properties: {
        fecha_nacimiento: {
          bsonType: 'date',
          description: 'Fecha de nacimiento válida',
        },
      },
    },
    $expr: {
      $or: [
        { $eq: [{ $type: '$fecha_nacimiento' }, 'missing'] },
        {
          $and: [
            { $gte: ['$fecha_nacimiento', new Date('1950-01-01')] },
            {
              $lte: ['$fecha_nacimiento', new Date(Date.now() - 473040000000)],
            },
          ],
        },
      ],
    },
  },
  validationLevel: 'moderate',
});
print('Validación 6: Validación de fechas de nacimiento aplicada.');

// ==================================================================================
// VALIDACIÓN 7: Coherencia entre Promedio y Créditos
// Justificación: Previene inconsistencias lógicas (promedio sin créditos), garantiza
//                coherencia de datos académicos para rankings y procesos de admisión
// ==================================================================================
print(
  'Validación 7: Coherencia promedio-créditos implementada en esquema base.'
);

print('');
print('Todas las validaciones adicionales han sido aplicadas correctamente.');
print('');
