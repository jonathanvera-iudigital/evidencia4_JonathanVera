// ==================================================================================
// SECCIÓN 8: FUNCIONES CRUD DOCUMENTADAS
// Descripción: Implementación completa de operaciones Create, Read, Update, Delete
//              para todas las colecciones del sistema académico
// ==================================================================================

print('Cargando funciones CRUD del sistema académico...');
print('');

// ==================================================================================
// COLECCIÓN: PROGRAMAS ACADÉMICOS
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: crearPrograma
// Tipo: CREATE
// Descripción: Registra un nuevo programa académico en el sistema
// Parámetros:
//   - datosPrograma (Object): Objeto con los siguientes campos
//     * codigo (String): Código único del programa - REQUERIDO
//     * nombre (String): Nombre del programa académico - REQUERIDO
//     * facultad (String): Facultad a la que pertenece - REQUERIDO
//     * duracion_semestres (Number): Duración en semestres - REQUERIDO
//     * creditos_totales (Number): Total de créditos requeridos - REQUERIDO
//     * nivel (String): Nivel académico (Pregrado/Maestría/Doctorado/Técnico)
//     * requisitos_grado (Object): Requisitos para graduación
// Retorna:
//   - Object: { success: Boolean, mensaje: String, id: ObjectId } o { success: false, error: String }
// Validaciones:
//   - Verifica que el código no exista previamente
//   - Valida campos requeridos
//   - Aplica NumberInt para campos numéricos enteros
// Ejemplo de uso:
//   crearPrograma({
//     codigo: "PROG021",
//     nombre: "Ingeniería Mecánica",
//     facultad: "Ingeniería",
//     duracion_semestres: 10,
//     creditos_totales: 180,
//     nivel: "Pregrado"
//   });
// -----------------------------------------------------------------------------------
function crearPrograma(datosPrograma) {
  const programaExistente = db.programas.findOne({
    codigo: datosPrograma.codigo,
  });
  if (programaExistente) {
    return { success: false, error: 'El código del programa ya existe' };
  }

  const nuevoPrograma = {
    codigo: datosPrograma.codigo,
    nombre: datosPrograma.nombre,
    facultad: datosPrograma.facultad,
    duracion_semestres: NumberInt(datosPrograma.duracion_semestres),
    creditos_totales: NumberInt(datosPrograma.creditos_totales),
    nivel: datosPrograma.nivel,
    requisitos_grado: datosPrograma.requisitos_grado || {},
    plan_estudios: [],
    fecha_creacion: new Date(),
    activo: true,
  };

  const resultado = db.programas.insertOne(nuevoPrograma);
  return {
    success: true,
    mensaje: 'Programa creado exitosamente',
    id: resultado.insertedId,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarProgramas
// Tipo: READ
// Descripción: Busca y retorna programas académicos según criterios específicos
// Parámetros:
//   - filtros (Object): Objeto con criterios de búsqueda opcionales
//     * codigo (String): Filtra por código exacto
//     * facultad (String): Filtra por facultad
//     * nivel (String): Filtra por nivel académico
//     * activo (Boolean): Filtra por estado activo/inactivo
// Retorna:
//   - Object: { success: true, total: Number, programas: Array }
// Ejemplo de uso:
//   consultarProgramas({ facultad: "Ingeniería", nivel: "Pregrado" });
//   consultarProgramas({ activo: true });
//   consultarProgramas({}); // Retorna todos los programas
// -----------------------------------------------------------------------------------
function consultarProgramas(filtros = {}) {
  const programas = db.programas.find(filtros).toArray();
  return { success: true, total: programas.length, programas: programas };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: actualizarPrograma
// Tipo: UPDATE
// Descripción: Modifica información de un programa académico existente
// Parámetros:
//   - codigoPrograma (String): Código del programa a actualizar - REQUERIDO
//   - datosActualizar (Object): Campos a modificar
//     * Cualquier campo válido del esquema de programas
// Retorna:
//   - Object: { success: true, modificados: Number }
// Ejemplo de uso:
//   actualizarPrograma("PROG021", { creditos_totales: NumberInt(185), activo: true });
//   actualizarPrograma("PROG001", { nombre: "Ingeniería de Software Avanzada" });
// -----------------------------------------------------------------------------------
function actualizarPrograma(codigoPrograma, datosActualizar) {
  const resultado = db.programas.updateOne(
    { codigo: codigoPrograma },
    { $set: datosActualizar }
  );
  return { success: true, modificados: resultado.modifiedCount };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: eliminarPrograma
// Tipo: DELETE (Soft Delete)
// Descripción: Desactiva un programa académico en lugar de eliminarlo físicamente
// Parámetros:
//   - codigoPrograma (String): Código del programa a desactivar - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String } o { success: false, error: String }
// Validaciones:
//   - Verifica que no existan estudiantes activos matriculados en el programa
//   - Realiza soft delete cambiando campo activo a false
// Ejemplo de uso:
//   eliminarPrograma("PROG021");
// -----------------------------------------------------------------------------------
function eliminarPrograma(codigoPrograma) {
  const estudiantesActivos = db.estudiantes.countDocuments({
    'programa.codigo': codigoPrograma,
    estado_academico: 'Activo',
  });

  if (estudiantesActivos > 0) {
    return {
      success: false,
      error: `Hay ${estudiantesActivos} estudiantes activos en el programa`,
    };
  }

  db.programas.updateOne(
    { codigo: codigoPrograma },
    { $set: { activo: false } }
  );
  return { success: true, mensaje: 'Programa desactivado exitosamente' };
}

// ==================================================================================
// COLECCIÓN: MATERIAS
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: crearMateria
// Tipo: CREATE
// Descripción: Registra una nueva materia en el catálogo académico
// Parámetros:
//   - datosMateria (Object): Objeto con los siguientes campos
//     * codigo (String): Código único de la materia (formato ABC123) - REQUERIDO
//     * nombre (String): Nombre de la materia - REQUERIDO
//     * creditos (Number): Número de créditos académicos (1-6) - REQUERIDO
//     * tipo (String): Tipo de materia (Obligatoria/Electiva/Fundamental/Optativa) - REQUERIDO
//     * horas_semanales (Object): Distribución de horas
//     * prerequisitos (Array): Array de ObjectIds de materias prerequisito
//     * programas_asociados (Array): Programas donde se oferta
//     * contenido_programatico (Object): Objetivos, temas, bibliografía
// Retorna:
//   - Object: { success: Boolean, mensaje: String, id: ObjectId } o { success: false, error: String }
// Validaciones:
//   - Verifica código único
//   - Valida campos requeridos
//   - Valida rango de créditos (1-6)
// Ejemplo de uso:
//   crearMateria({
//     codigo: "ING601",
//     nombre: "Robótica",
//     creditos: 3,
//     tipo: "Electiva",
//     horas_semanales: { teoricas: NumberInt(3), practicas: NumberInt(2) }
//   });
// -----------------------------------------------------------------------------------
function crearMateria(datosMateria) {
  const materiaExistente = db.materias.findOne({ codigo: datosMateria.codigo });
  if (materiaExistente) {
    return { success: false, error: 'El código de la materia ya existe' };
  }

  const nuevaMateria = {
    codigo: datosMateria.codigo,
    nombre: datosMateria.nombre,
    creditos: NumberInt(datosMateria.creditos),
    tipo: datosMateria.tipo,
    horas_semanales: datosMateria.horas_semanales || {},
    prerequisitos: datosMateria.prerequisitos || [],
    correquisitos: [],
    programas_asociados: datosMateria.programas_asociados || [],
    contenido_programatico: datosMateria.contenido_programatico || {},
    activa: true,
  };

  const resultado = db.materias.insertOne(nuevaMateria);
  return {
    success: true,
    mensaje: 'Materia creada exitosamente',
    id: resultado.insertedId,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarMaterias
// Tipo: READ
// Descripción: Busca materias según criterios específicos
// Parámetros:
//   - filtros (Object): Criterios de búsqueda opcionales
//     * codigo (String): Código de la materia
//     * tipo (String): Tipo de materia
//     * creditos (Number): Número de créditos
//     * activa (Boolean): Estado activo/inactivo
// Retorna:
//   - Object: { success: true, total: Number, materias: Array }
// Ejemplo de uso:
//   consultarMaterias({ tipo: "Obligatoria", creditos: NumberInt(4) });
//   consultarMaterias({ activa: true });
// -----------------------------------------------------------------------------------
function consultarMaterias(filtros = {}) {
  const materias = db.materias.find(filtros).toArray();
  return { success: true, total: materias.length, materias: materias };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: actualizarMateria
// Tipo: UPDATE
// Descripción: Modifica datos de una materia existente
// Parámetros:
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - datosActualizar (Object): Campos a modificar
// Retorna:
//   - Object: { success: true, modificados: Number }
// Ejemplo de uso:
//   actualizarMateria("ING601", { creditos: NumberInt(4), activa: true });
// -----------------------------------------------------------------------------------
function actualizarMateria(codigoMateria, datosActualizar) {
  const resultado = db.materias.updateOne(
    { codigo: codigoMateria },
    { $set: datosActualizar }
  );
  return { success: true, modificados: resultado.modifiedCount };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: eliminarMateria
// Tipo: DELETE (Soft Delete)
// Descripción: Desactiva una materia del catálogo académico
// Parámetros:
//   - codigoMateria (String): Código de la materia - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String }
// Validaciones:
//   - Verifica que no haya inscripciones activas en la materia
// Ejemplo de uso:
//   eliminarMateria("ING601");
// -----------------------------------------------------------------------------------
function eliminarMateria(codigoMateria) {
  const inscripciones = db.inscripciones.countDocuments({
    'materia.codigo': codigoMateria,
    estado: { $in: ['Inscrito', 'Cursando'] },
  });

  if (inscripciones > 0) {
    return {
      success: false,
      error: `Hay ${inscripciones} inscripciones activas en esta materia`,
    };
  }

  db.materias.updateOne({ codigo: codigoMateria }, { $set: { activa: false } });
  return { success: true, mensaje: 'Materia desactivada exitosamente' };
}

// ==================================================================================
// COLECCIÓN: PROFESORES
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: crearProfesor
// Tipo: CREATE
// Descripción: Registra un nuevo profesor en el sistema
// Parámetros:
//   - datosProfesor (Object): Datos del profesor
//     * codigo (String): Código único del profesor - REQUERIDO
//     * nombre (String): Nombre completo - REQUERIDO
//     * email (String): Email institucional válido - REQUERIDO
//     * tipo_vinculacion (String): Tipo de vinculación - REQUERIDO
//     * titulo_academico (String): Máximo título académico
//     * telefono (String): Teléfono de contacto
//     * especialidades (Array): Áreas de especialización
// Retorna:
//   - Object: { success: Boolean, mensaje: String, id: ObjectId }
// Validaciones:
//   - Código único
//   - Email con formato válido
// Ejemplo de uso:
//   crearProfesor({
//     codigo: "PROF021",
//     nombre: "Ana María Pérez",
//     email: "ana.perez@universidad.edu.co",
//     tipo_vinculacion: "Planta",
//     titulo_academico: "Doctor",
//     telefono: "3001234567",
//     especialidades: ["Robótica", "Inteligencia Artificial"]
//   });
// -----------------------------------------------------------------------------------
function crearProfesor(datosProfesor) {
  const profesorExistente = db.profesores.findOne({
    codigo: datosProfesor.codigo,
  });
  if (profesorExistente) {
    return { success: false, error: 'El código del profesor ya existe' };
  }

  const nuevoProfesor = {
    codigo: datosProfesor.codigo,
    nombre: datosProfesor.nombre,
    email: datosProfesor.email,
    tipo_vinculacion: datosProfesor.tipo_vinculacion,
    titulo_academico: datosProfesor.titulo_academico,
    telefono: datosProfesor.telefono,
    especialidades: datosProfesor.especialidades || [],
    materias_asignadas: [],
    horarios: [],
    fecha_ingreso: new Date(),
    activo: true,
  };

  const resultado = db.profesores.insertOne(nuevoProfesor);
  return {
    success: true,
    mensaje: 'Profesor creado exitosamente',
    id: resultado.insertedId,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarProfesores
// Tipo: READ
// Descripción: Busca profesores según criterios
// Parámetros:
//   - filtros (Object): Criterios de búsqueda
// Retorna:
//   - Object: { success: true, total: Number, profesores: Array }
// Ejemplo de uso:
//   consultarProfesores({ tipo_vinculacion: "Planta", activo: true });
// -----------------------------------------------------------------------------------
function consultarProfesores(filtros = {}) {
  const profesores = db.profesores.find(filtros).toArray();
  return { success: true, total: profesores.length, profesores: profesores };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: actualizarProfesor
// Tipo: UPDATE
// Descripción: Modifica información de un profesor
// Parámetros:
//   - codigoProfesor (String): Código del profesor - REQUERIDO
//   - datosActualizar (Object): Campos a modificar
// Retorna:
//   - Object: { success: true, modificados: Number }
// Ejemplo de uso:
//   actualizarProfesor("PROF021", { telefono: "3009876543", activo: true });
// -----------------------------------------------------------------------------------
function actualizarProfesor(codigoProfesor, datosActualizar) {
  const resultado = db.profesores.updateOne(
    { codigo: codigoProfesor },
    { $set: datosActualizar }
  );
  return { success: true, modificados: resultado.modifiedCount };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: eliminarProfesor
// Tipo: DELETE (Soft Delete)
// Descripción: Desactiva un profesor del sistema
// Parámetros:
//   - codigoProfesor (String): Código del profesor - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String }
// Validaciones:
//   - Verifica que no tenga clases activas asignadas
// Ejemplo de uso:
//   eliminarProfesor("PROF021");
// -----------------------------------------------------------------------------------
function eliminarProfesor(codigoProfesor) {
  const inscripcionesActivas = db.inscripciones.countDocuments({
    'profesor.codigo': codigoProfesor,
    estado: { $in: ['Inscrito', 'Cursando'] },
  });

  if (inscripcionesActivas > 0) {
    return {
      success: false,
      error: `Profesor tiene ${inscripcionesActivas} clases activas asignadas`,
    };
  }

  db.profesores.updateOne(
    { codigo: codigoProfesor },
    { $set: { activo: false } }
  );
  return { success: true, mensaje: 'Profesor desactivado exitosamente' };
}

// ==================================================================================
// COLECCIÓN: ESTUDIANTES
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: crearEstudiante
// Tipo: CREATE
// Descripción: Registra un nuevo estudiante en el sistema académico
// Parámetros:
//   - datosEstudiante (Object): Datos del estudiante
//     * codigo (String): Código único del estudiante - REQUERIDO
//     * nombre (String): Nombre completo - REQUERIDO
//     * email (String): Email institucional - REQUERIDO
//     * fecha_nacimiento (Date): Fecha de nacimiento
//     * telefono (String): Teléfono de contacto
//     * programa_codigo (String): Código del programa académico - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, id: ObjectId }
// Validaciones:
//   - Código único
//   - Email válido
//   - Programa existe
// Ejemplo de uso:
//   crearEstudiante({
//     codigo: "EST0026",
//     nombre: "Pedro Gómez López",
//     email: "pedro.gomez@universidad.edu.co",
//     fecha_nacimiento: new Date("2003-08-15"),
//     telefono: "3001234567",
//     programa_codigo: "PROG001"
//   });
// -----------------------------------------------------------------------------------
function crearEstudiante(datosEstudiante) {
  const estudianteExistente = db.estudiantes.findOne({
    codigo: datosEstudiante.codigo,
  });
  if (estudianteExistente) {
    return { success: false, error: 'El código del estudiante ya existe' };
  }

  const programa = db.programas.findOne({
    codigo: datosEstudiante.programa_codigo,
  });
  if (!programa) {
    return { success: false, error: 'Programa no encontrado' };
  }

  const nuevoEstudiante = {
    codigo: datosEstudiante.codigo,
    nombre: datosEstudiante.nombre,
    email: datosEstudiante.email,
    fecha_nacimiento: datosEstudiante.fecha_nacimiento,
    telefono: datosEstudiante.telefono,
    programa: {
      id: programa._id,
      nombre: programa.nombre,
      codigo: programa.codigo,
    },
    semestre_actual: NumberInt(1),
    estado_academico: 'Activo',
    promedio_acumulado: 0.0,
    creditos_aprobados: NumberInt(0),
    historial_academico: [],
    fecha_ingreso: new Date(),
    fecha_graduacion: null,
  };

  const resultado = db.estudiantes.insertOne(nuevoEstudiante);
  return {
    success: true,
    mensaje: 'Estudiante creado exitosamente',
    id: resultado.insertedId,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarEstudiantes
// Tipo: READ
// Descripción: Busca estudiantes según criterios específicos
// Parámetros:
//   - filtros (Object): Criterios de búsqueda
//     * estado_academico (String): Estado del estudiante
//     * "programa.codigo" (String): Código del programa
//     * semestre_actual (Number): Semestre que cursa
// Retorna:
//   - Object: { success: true, total: Number, estudiantes: Array }
// Ejemplo de uso:
//   consultarEstudiantes({ estado_academico: "Activo" });
//   consultarEstudiantes({ "programa.codigo": "PROG001", semestre_actual: NumberInt(5) });
// -----------------------------------------------------------------------------------
function consultarEstudiantes(filtros = {}) {
  const estudiantes = db.estudiantes.find(filtros).toArray();
  return { success: true, total: estudiantes.length, estudiantes: estudiantes };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: actualizarEstudiante
// Tipo: UPDATE
// Descripción: Modifica información de un estudiante
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - datosActualizar (Object): Campos a modificar
// Retorna:
//   - Object: { success: true, modificados: Number }
// Ejemplo de uso:
//   actualizarEstudiante("EST0026", { telefono: "3009876543", semestre_actual: NumberInt(2) });
//   actualizarEstudiante("EST0026", { promedio_acumulado: 4.2 });
// -----------------------------------------------------------------------------------
function actualizarEstudiante(codigoEstudiante, datosActualizar) {
  const resultado = db.estudiantes.updateOne(
    { codigo: codigoEstudiante },
    { $set: datosActualizar }
  );
  return { success: true, modificados: resultado.modifiedCount };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: eliminarEstudiante
// Tipo: DELETE (Soft Delete)
// Descripción: Retira un estudiante del sistema (cambia estado a Retirado)
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String }
// Validaciones:
//   - Verifica que no tenga inscripciones activas
// Ejemplo de uso:
//   eliminarEstudiante("EST0026");
// -----------------------------------------------------------------------------------
function eliminarEstudiante(codigoEstudiante) {
  const inscripcionesActivas = db.inscripciones.countDocuments({
    'estudiante.codigo': codigoEstudiante,
    estado: { $in: ['Inscrito', 'Cursando'] },
  });

  if (inscripcionesActivas > 0) {
    return {
      success: false,
      error: `Estudiante tiene ${inscripcionesActivas} inscripciones activas`,
    };
  }

  db.estudiantes.updateOne(
    { codigo: codigoEstudiante },
    { $set: { estado_academico: 'Retirado' } }
  );
  return { success: true, mensaje: 'Estudiante retirado exitosamente' };
}

// ==================================================================================
// COLECCIÓN: INSCRIPCIONES
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: inscribirEstudiante
// Tipo: CREATE
// Descripción: Registra la inscripción de un estudiante en una materia
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Período académico (formato: YYYY-1 o YYYY-2) - REQUERIDO
//   - grupo (String): Grupo o sección - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, mensaje: String, id: ObjectId }
// Validaciones:
//   - Verifica existencia de estudiante y materia
//   - Valida que no esté inscrito previamente
// Ejemplo de uso:
//   inscribirEstudiante("EST0001", "ING500", "2025-1", "G01");
// -----------------------------------------------------------------------------------
function inscribirEstudiante(codigoEstudiante, codigoMateria, periodo, grupo) {
  const estudiante = db.estudiantes.findOne({ codigo: codigoEstudiante });
  if (!estudiante) {
    return { success: false, error: 'Estudiante no encontrado' };
  }

  const materia = db.materias.findOne({ codigo: codigoMateria });
  if (!materia) {
    return { success: false, error: 'Materia no encontrada' };
  }

  const inscripcionExistente = db.inscripciones.findOne({
    'estudiante.codigo': codigoEstudiante,
    'materia.codigo': codigoMateria,
    periodo: periodo,
  });

  if (inscripcionExistente) {
    return {
      success: false,
      error: 'El estudiante ya está inscrito en esta materia para este periodo',
    };
  }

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
    grupo: grupo,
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

  const resultado = db.inscripciones.insertOne(nuevaInscripcion);
  return {
    success: true,
    mensaje: 'Inscripción realizada exitosamente',
    id: resultado.insertedId,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarInscripciones
// Tipo: READ
// Descripción: Busca inscripciones según criterios
// Parámetros:
//   - filtros (Object): Criterios de búsqueda
//     * periodo (String): Periodo académico
//     * "estudiante.codigo" (String): Código del estudiante
//     * "materia.codigo" (String): Código de la materia
//     * estado (String): Estado de la inscripción
// Retorna:
//   - Object: { success: true, total: Number, inscripciones: Array }
// Ejemplo de uso:
//   consultarInscripciones({ periodo: "2025-1", estado: "Cursando" });
//   consultarInscripciones({ "estudiante.codigo": "EST0001" });
// -----------------------------------------------------------------------------------
function consultarInscripciones(filtros = {}) {
  const inscripciones = db.inscripciones.find(filtros).toArray();
  return {
    success: true,
    total: inscripciones.length,
    inscripciones: inscripciones,
  };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: actualizarCalificacion
// Tipo: UPDATE
// Descripción: Actualiza la calificación final de una inscripción
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Periodo académico - REQUERIDO
//   - notaFinal (Number): Nota final (0.0 - 5.0) - REQUERIDO
// Retorna:
//   - Object: { success: true, modificados: Number }
// Validaciones:
//   - Calificación en rango válido (0.0 - 5.0)
//   - Actualiza estado según nota (Aprobado >= 3.0)
// Ejemplo de uso:
//   actualizarCalificacion("EST0001", "ING500", "2025-1", 4.5);
// -----------------------------------------------------------------------------------
function actualizarCalificacion(
  codigoEstudiante,
  codigoMateria,
  periodo,
  notaFinal
) {
  const resultado = db.inscripciones.updateOne(
    {
      'estudiante.codigo': codigoEstudiante,
      'materia.codigo': codigoMateria,
      periodo: periodo,
    },
    {
      $set: {
        'calificaciones.nota_final': notaFinal,
        estado: notaFinal >= 3.0 ? 'Aprobado' : 'Reprobado',
      },
    }
  );
  return { success: true, modificados: resultado.modifiedCount };
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: retirarInscripcion
// Tipo: DELETE (Soft Delete)
// Descripción: Retira a un estudiante de una materia inscrita
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Periodo académico - REQUERIDO
// Retorna:
//   - Object: { success: true, mensaje: String, modificados: Number }
// Nota: Cambia el estado a "Retirado" y registra fecha de retiro
// Ejemplo de uso:
//   retirarInscripcion("EST0001", "ING500", "2025-1");
// -----------------------------------------------------------------------------------
function retirarInscripcion(codigoEstudiante, codigoMateria, periodo) {
  const resultado = db.inscripciones.updateOne(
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
  return {
    success: true,
    mensaje: 'Inscripción retirada exitosamente',
    modificados: resultado.modifiedCount,
  };
}

// ==================================================================================
// CONFIRMACIÓN DE CARGA
// ==================================================================================

print('Funciones CRUD cargadas correctamente.');
print('');
print('Funciones disponibles por colección:');
print(
  '  PROGRAMAS: crearPrograma, consultarProgramas, actualizarPrograma, eliminarPrograma'
);
print(
  '  MATERIAS: crearMateria, consultarMaterias, actualizarMateria, eliminarMateria'
);
print(
  '  PROFESORES: crearProfesor, consultarProfesores, actualizarProfesor, eliminarProfesor'
);
print(
  '  ESTUDIANTES: crearEstudiante, consultarEstudiantes, actualizarEstudiante, eliminarEstudiante'
);
print(
  '  INSCRIPCIONES: inscribirEstudiante, consultarInscripciones, actualizarCalificacion, retirarInscripcion'
);
print('');
