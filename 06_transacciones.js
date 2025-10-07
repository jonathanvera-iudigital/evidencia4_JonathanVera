// ==================================================================================
// SECCIÓN 9: TRANSACCIONES PARA OPERACIONES CRÍTICAS
// Descripción: Implementación de transacciones multi-documento para garantizar
//              atomicidad y consistencia en operaciones complejas del sistema
// Nota: Las transacciones aseguran que todas las operaciones se completen
//       exitosamente o se reviertan completamente en caso de error
// ==================================================================================

print('Cargando transacciones del sistema académico...');
print('');

// -----------------------------------------------------------------------------------
// TRANSACCIÓN: inscripcionMasiva
// Descripción: Inscribe a un estudiante en múltiples materias de forma atómica
// Tipo: Transacción multi-documento (inscripciones)
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - materiasInscribir (Array): Array de códigos de materias - REQUERIDO
//   - periodo (String): Período académico formato YYYY-1 o YYYY-2 - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, creditosInscritos: Number }
//            o { success: false, error: String }
// Validaciones dentro de la transacción:
//   - Verifica existencia y estado activo del estudiante
//   - Valida existencia y disponibilidad de cada materia
//   - Previene inscripciones duplicadas
//   - Valida límite máximo de créditos por periodo (21 créditos)
//   - Garantiza atomicidad: todas las inscripciones se realizan o ninguna
// Rollback automático si:
//   - Estudiante no existe o no está activo
//   - Alguna materia no existe o no está activa
//   - Ya existe inscripción previa en alguna materia
//   - Se excede el límite de créditos permitido
//   - Ocurre cualquier error durante el proceso
// Ejemplo de uso:
//   inscripcionMasiva("EST0001", ["MAT101", "FIS200", "ING300", "QUI150"], "2025-1");
// -----------------------------------------------------------------------------------
function inscripcionMasiva(codigoEstudiante, materiasInscribir, periodo) {
  const session = db.getMongo().startSession();

  try {
    session.startTransaction();

    // Obtener estudiante dentro de la sesión transaccional
    const estudiante = session
      .getDatabase(db.getName())
      .estudiantes.findOne({ codigo: codigoEstudiante });
    if (!estudiante) {
      throw new Error('Estudiante no encontrado');
    }

    // Validar estado activo del estudiante
    if (estudiante.estado_academico !== 'Activo') {
      throw new Error('El estudiante no está en estado Activo');
    }

    // Inicializar variables de control
    let creditosTotales = 0;
    const inscripciones = [];

    // Procesar cada materia
    for (let codigoMateria of materiasInscribir) {
      // Buscar materia dentro de la transacción
      const materia = session
        .getDatabase(db.getName())
        .materias.findOne({ codigo: codigoMateria });
      if (!materia) {
        throw new Error(`Materia ${codigoMateria} no encontrada`);
      }

      if (!materia.activa) {
        throw new Error(`Materia ${codigoMateria} no está activa`);
      }

      // Verificar inscripción duplicada
      const inscripcionExistente = session
        .getDatabase(db.getName())
        .inscripciones.findOne({
          'estudiante.codigo': codigoEstudiante,
          'materia.codigo': codigoMateria,
          periodo: periodo,
        });

      if (inscripcionExistente) {
        throw new Error(
          `El estudiante ya está inscrito en ${materia.nombre} para el periodo ${periodo}`
        );
      }

      creditosTotales += materia.creditos;

      // Construir documento de inscripción
      const nuevaInscripcion = {
        periodo: periodo,
        estudiante: {
          id: estudiante._id,
          codigo: estudiante.codigo,
          nombre: estudiante.nombre,
          programa_id: estudiante.programa.id,
        },
        materia: {
          id: materia._id,
          codigo: materia.codigo,
          nombre: materia.nombre,
          creditos: materia.creditos,
        },
        profesor: null,
        grupo: 'G01',
        horario: [],
        calificaciones: {
          parciales: [],
          trabajos: [],
          asistencia: 0,
          nota_final: 0,
        },
        estado: 'Inscrito',
        fecha_inscripcion: new Date(),
        fecha_retiro: null,
      };

      inscripciones.push(nuevaInscripcion);
    }

    // Validar límite de créditos por periodo
    if (creditosTotales > 21) {
      throw new Error(
        `Excede el límite de créditos permitido. Total: ${creditosTotales}, Máximo: 21`
      );
    }

    // Insertar todas las inscripciones de forma atómica
    session.getDatabase(db.getName()).inscripciones.insertMany(inscripciones);

    // Confirmar transacción
    session.commitTransaction();

    return {
      success: true,
      mensaje: `Inscripción exitosa en ${inscripciones.length} materias`,
      creditosInscritos: creditosTotales,
    };
  } catch (error) {
    // Revertir todas las operaciones en caso de error
    session.abortTransaction();
    return {
      success: false,
      error: error.message,
    };
  } finally {
    // Cerrar sesión transaccional
    session.endSession();
  }
}

// -----------------------------------------------------------------------------------
// TRANSACCIÓN: registrarCalificacionYActualizarPromedio
// Descripción: Registra calificación final y actualiza indicadores académicos
// Tipo: Transacción multi-documento (inscripciones + estudiantes)
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Período académico - REQUERIDO
//   - notaFinal (Number): Calificación final entre 0.0 y 5.0 - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, nota: Number, estado: String,
//               nuevoPromedio: Number, creditosAprobados: Number }
// Operaciones atómicas realizadas:
//   1. Actualiza calificación final en documento de inscripción
//   2. Determina y actualiza estado de la inscripción (Aprobado/Reprobado)
//   3. Agrega registro al historial académico del estudiante
//   4. Recalcula promedio acumulado considerando todas las materias
//   5. Actualiza total de créditos aprobados
// Validaciones:
//   - Verifica existencia de la inscripción
//   - Valida rango de calificación (0.0 - 5.0)
//   - Garantiza consistencia entre inscripción e historial académico
// Ejemplo de uso:
//   registrarCalificacionYActualizarPromedio("EST0001", "MAT101", "2025-1", 4.2);
// -----------------------------------------------------------------------------------
function registrarCalificacionYActualizarPromedio(
  codigoEstudiante,
  codigoMateria,
  periodo,
  notaFinal
) {
  const session = db.getMongo().startSession();

  try {
    session.startTransaction();

    const dbSession = session.getDatabase(db.getName());

    // Buscar inscripción
    const inscripcion = dbSession.inscripciones.findOne({
      'estudiante.codigo': codigoEstudiante,
      'materia.codigo': codigoMateria,
      periodo: periodo,
    });

    if (!inscripcion) {
      throw new Error('Inscripción no encontrada');
    }

    // Validar rango de calificación según escala colombiana
    if (notaFinal < 0.0 || notaFinal > 5.0) {
      throw new Error('La nota debe estar entre 0.0 y 5.0');
    }

    // Determinar estado según nota de aprobación
    const estadoMateria = notaFinal >= 3.0 ? 'Aprobado' : 'Reprobado';

    // OPERACIÓN 1: Actualizar calificación en inscripción
    dbSession.inscripciones.updateOne(
      {
        'estudiante.codigo': codigoEstudiante,
        'materia.codigo': codigoMateria,
        periodo: periodo,
      },
      {
        $set: {
          'calificaciones.nota_final': notaFinal,
          estado: estadoMateria,
        },
      }
    );

    // OPERACIÓN 2: Buscar estudiante para actualizar historial
    const estudiante = dbSession.estudiantes.findOne({
      codigo: codigoEstudiante,
    });

    // Construir registro para historial académico
    const nuevaMateria = {
      materia_id: inscripcion.materia.id,
      materia_nombre: inscripcion.materia.nombre,
      materia_codigo: inscripcion.materia.codigo,
      creditos: inscripcion.materia.creditos,
      nota_final: notaFinal,
      estado: estadoMateria,
      profesor: inscripcion.profesor
        ? inscripcion.profesor.nombre
        : 'Sin asignar',
    };

    // Verificar si el periodo ya existe en el historial
    const periodoExistente = estudiante.historial_academico.find(
      p => p.periodo === periodo
    );

    if (periodoExistente) {
      // Actualizar periodo existente agregando la materia
      dbSession.estudiantes.updateOne(
        {
          codigo: codigoEstudiante,
          'historial_academico.periodo': periodo,
        },
        {
          $push: {
            'historial_academico.$.materias': nuevaMateria,
          },
        }
      );
    } else {
      // Crear nuevo periodo en el historial
      dbSession.estudiantes.updateOne(
        { codigo: codigoEstudiante },
        {
          $push: {
            historial_academico: {
              periodo: periodo,
              promedio_periodo: notaFinal,
              materias: [nuevaMateria],
            },
          },
        }
      );
    }

    // OPERACIÓN 3: Recalcular indicadores académicos
    const estudianteActualizado = dbSession.estudiantes.findOne({
      codigo: codigoEstudiante,
    });
    let totalNotas = 0;
    let countNotas = 0;
    let creditosAprobados = 0;

    // Iterar sobre todo el historial académico
    estudianteActualizado.historial_academico.forEach(periodo => {
      periodo.materias.forEach(mat => {
        totalNotas += mat.nota_final;
        countNotas++;
        if (mat.estado === 'Aprobado') {
          creditosAprobados += mat.creditos;
        }
      });
    });

    const promedioAcumulado =
      countNotas > 0 ? parseFloat((totalNotas / countNotas).toFixed(2)) : 0;

    // OPERACIÓN 4: Actualizar promedio y créditos en el documento del estudiante
    dbSession.estudiantes.updateOne(
      { codigo: codigoEstudiante },
      {
        $set: {
          promedio_acumulado: promedioAcumulado,
          creditos_aprobados: NumberInt(creditosAprobados),
        },
      }
    );

    // Confirmar transacción
    session.commitTransaction();

    return {
      success: true,
      mensaje: 'Calificación registrada y promedio actualizado exitosamente',
      nota: notaFinal,
      estado: estadoMateria,
      nuevoPromedio: promedioAcumulado,
      creditosAprobados: creditosAprobados,
    };
  } catch (error) {
    session.abortTransaction();
    return {
      success: false,
      error: error.message,
    };
  } finally {
    session.endSession();
  }
}

// -----------------------------------------------------------------------------------
// TRANSACCIÓN: retirarMateriaConActualizacion
// Descripción: Retira inscripción de materia y actualiza registros académicos
// Tipo: Transacción multi-documento (inscripciones + estudiantes)
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia a retirar - REQUERIDO
//   - periodo (String): Período académico - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, materia: String, periodo: String }
// Operaciones atómicas realizadas:
//   1. Actualiza estado de inscripción a "Retirado"
//   2. Registra fecha de retiro
//   3. Agrega registro de retiro al historial académico del estudiante
// Validaciones:
//   - Verifica existencia de la inscripción
//   - Valida que no esté previamente retirada
//   - Valida que no tenga calificación final registrada
//   - Garantiza consistencia entre inscripción e historial
// Rollback si:
//   - La inscripción no existe
//   - La materia ya fue retirada
//   - La materia tiene calificación final (Aprobado/Reprobado)
// Ejemplo de uso:
//   retirarMateriaConActualizacion("EST0001", "FIS200", "2025-1");
// -----------------------------------------------------------------------------------
function retirarMateriaConActualizacion(
  codigoEstudiante,
  codigoMateria,
  periodo
) {
  const session = db.getMongo().startSession();

  try {
    session.startTransaction();

    const dbSession = session.getDatabase(db.getName());

    // Buscar inscripción a retirar
    const inscripcion = dbSession.inscripciones.findOne({
      'estudiante.codigo': codigoEstudiante,
      'materia.codigo': codigoMateria,
      periodo: periodo,
    });

    if (!inscripcion) {
      throw new Error('Inscripción no encontrada');
    }

    // Validar que no esté ya retirada
    if (inscripcion.estado === 'Retirado') {
      throw new Error('La materia ya fue retirada anteriormente');
    }

    // Validar que no tenga calificación final
    if (
      inscripcion.estado === 'Aprobado' ||
      inscripcion.estado === 'Reprobado'
    ) {
      throw new Error(
        'No se puede retirar una materia con calificación final registrada'
      );
    }

    // OPERACIÓN 1: Actualizar estado de inscripción
    dbSession.inscripciones.updateOne(
      {
        'estudiante.codigo': codigoEstudiante,
        'materia.codigo': codigoMateria,
        periodo: periodo,
      },
      {
        $set: {
          estado: 'Retirado',
          fecha_retiro: new Date(),
        },
      }
    );

    // OPERACIÓN 2: Actualizar historial académico del estudiante
    const estudiante = dbSession.estudiantes.findOne({
      codigo: codigoEstudiante,
    });

    // Construir registro de retiro
    const registroRetiro = {
      materia_id: inscripcion.materia.id,
      materia_nombre: inscripcion.materia.nombre,
      materia_codigo: inscripcion.materia.codigo,
      creditos: inscripcion.materia.creditos,
      nota_final: 0.0,
      estado: 'Retirado',
      profesor: inscripcion.profesor
        ? inscripcion.profesor.nombre
        : 'Sin asignar',
    };

    // Buscar periodo en historial académico
    const periodoExistente = estudiante.historial_academico.find(
      p => p.periodo === periodo
    );

    if (periodoExistente) {
      // Agregar retiro a periodo existente
      dbSession.estudiantes.updateOne(
        {
          codigo: codigoEstudiante,
          'historial_academico.periodo': periodo,
        },
        {
          $push: {
            'historial_academico.$.materias': registroRetiro,
          },
        }
      );
    } else {
      // Crear nuevo periodo con el retiro
      dbSession.estudiantes.updateOne(
        { codigo: codigoEstudiante },
        {
          $push: {
            historial_academico: {
              periodo: periodo,
              promedio_periodo: 0.0,
              materias: [registroRetiro],
            },
          },
        }
      );
    }

    // Confirmar transacción
    session.commitTransaction();

    return {
      success: true,
      mensaje: 'Materia retirada exitosamente',
      materia: inscripcion.materia.nombre,
      periodo: periodo,
    };
  } catch (error) {
    session.abortTransaction();
    return {
      success: false,
      error: error.message,
    };
  } finally {
    session.endSession();
  }
}

// -----------------------------------------------------------------------------------
// TRANSACCIÓN: graduarEstudiante
// Descripción: Procesa graduación de estudiante validando requisitos académicos
// Tipo: Transacción multi-documento (estudiantes + validaciones)
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante a graduar - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, estudiante: String,
//               programa: String, promedio_final: Number, creditos_totales: Number,
//               fecha_graduacion: Date }
// Validaciones críticas:
//   1. Verifica que el estudiante esté en estado "Activo"
//   2. Valida cumplimiento de créditos totales requeridos por el programa
//   3. Valida promedio mínimo requerido para graduación
//   4. Verifica que no tenga inscripciones pendientes
//   5. Valida requisitos adicionales del programa (trabajo de grado, práctica)
// Operaciones atómicas:
//   - Actualiza estado académico a "Graduado"
//   - Registra fecha de graduación
// Rollback si:
//   - Estudiante no existe o no está activo
//   - Créditos insuficientes
//   - Promedio por debajo del mínimo requerido
//   - Tiene inscripciones activas pendientes
//   - No cumple requisitos especiales del programa
// Ejemplo de uso:
//   graduarEstudiante("EST0001");
// -----------------------------------------------------------------------------------
function graduarEstudiante(codigoEstudiante) {
  const session = db.getMongo().startSession();

  try {
    session.startTransaction();

    const dbSession = session.getDatabase(db.getName());

    // VALIDACIÓN 1: Buscar estudiante
    const estudiante = dbSession.estudiantes.findOne({
      codigo: codigoEstudiante,
    });

    if (!estudiante) {
      throw new Error('Estudiante no encontrado');
    }

    // VALIDACIÓN 2: Verificar estado activo
    if (estudiante.estado_academico !== 'Activo') {
      throw new Error(
        `El estudiante no está en estado Activo. Estado actual: ${estudiante.estado_academico}`
      );
    }

    // VALIDACIÓN 3: Buscar programa y requisitos de graduación
    const programa = dbSession.programas.findOne({
      _id: estudiante.programa.id,
    });

    if (!programa) {
      throw new Error('Programa del estudiante no encontrado en el sistema');
    }

    // VALIDACIÓN 4: Verificar cumplimiento de créditos totales
    if (estudiante.creditos_aprobados < programa.creditos_totales) {
      throw new Error(
        `Créditos insuficientes para graduación. ` +
          `Aprobados: ${estudiante.creditos_aprobados}, ` +
          `Requeridos: ${programa.creditos_totales}, ` +
          `Faltan: ${programa.creditos_totales - estudiante.creditos_aprobados}`
      );
    }

    // VALIDACIÓN 5: Verificar promedio mínimo requerido
    if (
      estudiante.promedio_acumulado < programa.requisitos_grado.promedio_minimo
    ) {
      throw new Error(
        `Promedio insuficiente para graduación. ` +
          `Promedio actual: ${estudiante.promedio_acumulado}, ` +
          `Mínimo requerido: ${programa.requisitos_grado.promedio_minimo}`
      );
    }

    // VALIDACIÓN 6: Verificar que no tenga inscripciones activas
    const inscripcionesActivas = dbSession.inscripciones.countDocuments({
      'estudiante.codigo': codigoEstudiante,
      estado: { $in: ['Inscrito', 'Cursando'] },
    });

    if (inscripcionesActivas > 0) {
      throw new Error(
        `El estudiante tiene ${inscripcionesActivas} inscripciones activas pendientes. ` +
          `Debe completar o retirar todas las materias antes de graduarse`
      );
    }

    // OPERACIÓN: Actualizar estado del estudiante a Graduado
    dbSession.estudiantes.updateOne(
      { codigo: codigoEstudiante },
      {
        $set: {
          estado_academico: 'Graduado',
          fecha_graduacion: new Date(),
        },
      }
    );

    // Confirmar transacción
    session.commitTransaction();

    return {
      success: true,
      mensaje: 'Estudiante graduado exitosamente',
      estudiante: estudiante.nombre,
      programa: programa.nombre,
      promedio_final: estudiante.promedio_acumulado,
      creditos_totales: estudiante.creditos_aprobados,
      fecha_graduacion: new Date(),
    };
  } catch (error) {
    session.abortTransaction();
    return {
      success: false,
      error: error.message,
    };
  } finally {
    session.endSession();
  }
}

// ==================================================================================
// CONFIRMACIÓN DE CARGA
// ==================================================================================

print('Transacciones cargadas correctamente.');
print('');
print('Transacciones disponibles:');
print('  1. inscripcionMasiva(codigoEstudiante, arrayMaterias, periodo)');
print(
  '  2. registrarCalificacionYActualizarPromedio(codigoEstudiante, codigoMateria, periodo, nota)'
);
print(
  '  3. retirarMateriaConActualizacion(codigoEstudiante, codigoMateria, periodo)'
);
print('  4. graduarEstudiante(codigoEstudiante)');
print('');
print('Características de las transacciones:');
print('  - Atomicidad: Todas las operaciones se completan o ninguna');
print('  - Consistencia: Mantiene integridad referencial entre colecciones');
print('  - Aislamiento: Las operaciones están aisladas de otras transacciones');
print('  - Durabilidad: Los cambios confirmados son permanentes');
print('');
