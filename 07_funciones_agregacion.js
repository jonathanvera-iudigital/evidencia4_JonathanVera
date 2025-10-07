// ==================================================================================
// SECCIÓN 10: FUNCIONES DE AGREGACIÓN Y REPORTES ANALÍTICOS
// Descripción: Pipeline de agregación para análisis académico y generación de
//              reportes estadísticos equivalentes a procedimientos almacenados SQL
// Propósito: Proporcionar insights sobre rendimiento académico, deserción,
//            carga docente y cumplimiento de objetivos institucionales
// ==================================================================================

print('Cargando funciones de agregación y reportes...');
print('');

// -----------------------------------------------------------------------------------
// AGREGACIÓN: promedioCalificacionesPorMateria
// Descripción: Calcula estadísticas de rendimiento por materia en un periodo
// Propósito de negocio: Identificar materias con bajo rendimiento para intervención
//                       pedagógica, ajuste de contenidos o refuerzo docente
// Parámetros:
//   - periodo (String): Período académico formato YYYY-1 o YYYY-2 - REQUERIDO
// Retorna:
//   - Array de objetos con estadísticas por materia:
//     * codigo_materia: Código de la materia
//     * nombre_materia: Nombre de la materia
//     * promedio_general: Promedio de calificaciones
//     * total_estudiantes: Total de inscritos con calificación
//     * aprobados: Cantidad de estudiantes aprobados
//     * reprobados: Cantidad de estudiantes reprobados
//     * tasa_aprobacion: Porcentaje de aprobación
// Pipeline de agregación:
//   1. $match: Filtra inscripciones del periodo con calificación final
//   2. $group: Agrupa por materia y calcula estadísticas
//   3. $project: Formatea salida con cálculos derivados
//   4. $sort: Ordena por promedio descendente
// Casos de uso:
//   - Evaluación de calidad académica por materia
//   - Identificación de materias problemáticas
//   - Planificación de estrategias de refuerzo
//   - Informes de gestión académica
// Ejemplo de uso:
//   promedioCalificacionesPorMateria("2024-1");
//   promedioCalificacionesPorMateria("2025-1");
// -----------------------------------------------------------------------------------
function promedioCalificacionesPorMateria(periodo) {
  return db.inscripciones
    .aggregate([
      {
        $match: {
          periodo: periodo,
          estado: { $in: ['Aprobado', 'Reprobado'] },
        },
      },
      {
        $group: {
          _id: '$materia.codigo',
          materia_nombre: { $first: '$materia.nombre' },
          promedio: { $avg: '$calificaciones.nota_final' },
          total_estudiantes: { $sum: 1 },
          aprobados: {
            $sum: {
              $cond: [{ $eq: ['$estado', 'Aprobado'] }, 1, 0],
            },
          },
          reprobados: {
            $sum: {
              $cond: [{ $eq: ['$estado', 'Reprobado'] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          codigo_materia: '$_id',
          nombre_materia: '$materia_nombre',
          promedio_general: { $round: ['$promedio', 2] },
          total_estudiantes: 1,
          aprobados: 1,
          reprobados: 1,
          tasa_aprobacion: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$aprobados', '$total_estudiantes'] },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: { promedio_general: -1 },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: estudiantesEnRiesgo
// Descripción: Identifica estudiantes activos con bajo rendimiento académico
// Propósito de negocio: Sistema de alerta temprana para prevención de deserción
//                       y activación de programas de acompañamiento estudiantil
// Parámetros: Ninguno
// Retorna:
//   - Array de estudiantes en riesgo académico con:
//     * codigo: Código del estudiante
//     * nombre: Nombre completo
//     * email: Correo institucional para contacto
//     * programa: Programa académico
//     * semestre_actual: Semestre que cursa
//     * promedio_acumulado: Promedio académico actual
//     * creditos_aprobados: Créditos acumulados
//     * nivel_riesgo: Clasificación (Crítico/Alto/Medio)
//     * diferencia_promedio_minimo: Puntos por debajo del mínimo de graduación
// Clasificación de riesgo:
//   - Crítico: Promedio < 2.0 (riesgo de suspensión)
//   - Alto: Promedio entre 2.0 y 2.5 (requiere intervención inmediata)
//   - Medio: Promedio entre 2.5 y 3.0 (monitoreo y apoyo)
// Pipeline de agregación:
//   1. $match: Filtra estudiantes activos con promedio < 3.0
//   2. $lookup: Obtiene información del programa para requisitos
//   3. $project: Calcula nivel de riesgo y diferencia con mínimo requerido
//   4. $sort: Ordena por promedio ascendente (casos críticos primero)
// Casos de uso:
//   - Programas de tutorías y acompañamiento
//   - Asignación de recursos de apoyo académico
//   - Seguimiento de bienestar estudiantil
//   - Prevención de deserción académica
// Ejemplo de uso:
//   estudiantesEnRiesgo();
// -----------------------------------------------------------------------------------
function estudiantesEnRiesgo() {
  return db.estudiantes
    .aggregate([
      {
        $match: {
          promedio_acumulado: { $lt: 3.0 },
          estado_academico: 'Activo',
        },
      },
      {
        $lookup: {
          from: 'programas',
          localField: 'programa.id',
          foreignField: '_id',
          as: 'programa_info',
        },
      },
      {
        $unwind: '$programa_info',
      },
      {
        $project: {
          _id: 0,
          codigo: 1,
          nombre: 1,
          email: 1,
          programa: '$programa.nombre',
          semestre_actual: 1,
          promedio_acumulado: { $round: ['$promedio_acumulado', 2] },
          creditos_aprobados: 1,
          nivel_riesgo: {
            $switch: {
              branches: [
                {
                  case: { $lt: ['$promedio_acumulado', 2.0] },
                  then: 'Crítico',
                },
                { case: { $lt: ['$promedio_acumulado', 2.5] }, then: 'Alto' },
                { case: { $lt: ['$promedio_acumulado', 3.0] }, then: 'Medio' },
              ],
              default: 'Bajo',
            },
          },
          diferencia_promedio_minimo: {
            $round: [
              {
                $subtract: [
                  '$programa_info.requisitos_grado.promedio_minimo',
                  '$promedio_acumulado',
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: { promedio_acumulado: 1 },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: materiasMasReprobadas
// Descripción: Genera ranking de materias con mayor índice de reprobación
// Propósito de negocio: Identificar materias críticas que requieren intervención
//                       curricular, metodológica o de recursos docentes
// Parámetros:
//   - limite (Number): Cantidad de materias a retornar (default: 10)
// Retorna:
//   - Array de materias ordenadas por reprobación con:
//     * codigo_materia: Código de la materia
//     * nombre_materia: Nombre de la materia
//     * creditos: Créditos académicos
//     * total_reprobados: Cantidad total de reprobaciones
//     * total_inscritos: Total de estudiantes que cursaron la materia
//     * promedio_nota_reprobados: Promedio de quienes reprobaron
//     * tasa_reprobacion: Porcentaje de reprobación
// Pipeline de agregación:
//   1. $match: Filtra inscripciones con estado Reprobado
//   2. $group: Agrupa por materia y cuenta reprobaciones
//   3. $lookup: Obtiene total de inscritos histórico
//   4. $project: Calcula tasa de reprobación y formatea salida
//   5. $sort: Ordena por cantidad de reprobados descendente
//   6. $limit: Limita resultados al top N
// Indicadores clave:
//   - Tasa de reprobación > 40%: Crítico - revisión curricular urgente
//   - Tasa de reprobación 25-40%: Alto - evaluación metodológica
//   - Tasa de reprobación < 25%: Normal - monitoreo estándar
// Casos de uso:
//   - Rediseño curricular de materias problemáticas
//   - Asignación de profesores experimentados
//   - Implementación de pre-cursos o tutorías
//   - Planificación presupuestal para recursos educativos
// Ejemplo de uso:
//   materiasMasReprobadas(10);  // Top 10
//   materiasMasReprobadas(5);   // Top 5
// -----------------------------------------------------------------------------------
function materiasMasReprobadas(limite = 10) {
  return db.inscripciones
    .aggregate([
      {
        $match: {
          estado: 'Reprobado',
        },
      },
      {
        $group: {
          _id: '$materia.codigo',
          nombre_materia: { $first: '$materia.nombre' },
          creditos: { $first: '$materia.creditos' },
          total_reprobados: { $sum: 1 },
          promedio_nota_reprobados: { $avg: '$calificaciones.nota_final' },
        },
      },
      {
        $lookup: {
          from: 'inscripciones',
          let: { codigo_mat: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$materia.codigo', '$$codigo_mat'] },
                estado: { $in: ['Aprobado', 'Reprobado'] },
              },
            },
            { $count: 'total' },
          ],
          as: 'total_inscritos',
        },
      },
      {
        $unwind: { path: '$total_inscritos', preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          _id: 0,
          codigo_materia: '$_id',
          nombre_materia: 1,
          creditos: 1,
          total_reprobados: 1,
          total_inscritos: { $ifNull: ['$total_inscritos.total', 0] },
          promedio_nota_reprobados: {
            $round: ['$promedio_nota_reprobados', 2],
          },
          tasa_reprobacion: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: [
                      '$total_reprobados',
                      { $ifNull: ['$total_inscritos.total', 1] },
                    ],
                  },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: { total_reprobados: -1 },
      },
      {
        $limit: limite,
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: cargaAcademicaProfesores
// Descripción: Analiza distribución de carga docente por periodo académico
// Propósito de negocio: Planificación de recursos humanos, equidad en asignación
//                       de carga y cumplimiento de normativa laboral docente
// Parámetros:
//   - periodo (String): Período académico - REQUERIDO
// Retorna:
//   - Array de profesores con estadísticas de carga:
//     * codigo_profesor: Código del docente
//     * nombre_profesor: Nombre completo
//     * tipo_vinculacion: Tipo de contrato (Planta/Cátedra/Ocasional/Visitante)
//     * titulo_academico: Nivel de formación
//     * total_materias: Cantidad de materias diferentes
//     * total_grupos: Cantidad de grupos asignados
//     * total_estudiantes: Suma total de estudiantes
//     * carga_promedio_por_grupo: Promedio de estudiantes por grupo
//     * nivel_carga: Clasificación (Alta/Media/Baja)
//     * materias_detalle: Array con detalle de asignaciones
// Clasificación de carga docente:
//   - Alta: 8 o más grupos (posible sobrecarga)
//   - Media: 5 a 7 grupos (carga estándar)
//   - Baja: Menos de 5 grupos (sub-utilización)
// Pipeline de agregación:
//   1. $match: Filtra inscripciones del periodo con profesor asignado
//   2. $group: Agrupa por profesor y calcula estadísticas
//   3. $lookup: Obtiene información adicional del profesor
//   4. $project: Calcula indicadores derivados y clasifica carga
//   5. $sort: Ordena por total de estudiantes descendente
// Casos de uso:
//   - Planificación de contratación docente
//   - Redistribución equitativa de carga
//   - Cumplimiento de normativa laboral
//   - Identificación de profesores sub-utilizados
//   - Evaluación de capacidad institucional
// Ejemplo de uso:
//   cargaAcademicaProfesores("2024-1");
//   cargaAcademicaProfesores("2025-2");
// -----------------------------------------------------------------------------------
function cargaAcademicaProfesores(periodo) {
  return db.inscripciones
    .aggregate([
      {
        $match: {
          periodo: periodo,
          profesor: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$profesor.codigo',
          nombre_profesor: { $first: '$profesor.nombre' },
          materias_asignadas: {
            $addToSet: {
              codigo: '$materia.codigo',
              nombre: '$materia.nombre',
              grupo: '$grupo',
            },
          },
          total_estudiantes: { $sum: 1 },
          total_grupos: {
            $addToSet: { materia: '$materia.codigo', grupo: '$grupo' },
          },
        },
      },
      {
        $lookup: {
          from: 'profesores',
          localField: '_id',
          foreignField: 'codigo',
          as: 'info_profesor',
        },
      },
      {
        $unwind: { path: '$info_profesor', preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          _id: 0,
          codigo_profesor: '$_id',
          nombre_profesor: 1,
          tipo_vinculacion: '$info_profesor.tipo_vinculacion',
          titulo_academico: '$info_profesor.titulo_academico',
          total_materias: { $size: '$materias_asignadas' },
          total_grupos: { $size: '$total_grupos' },
          total_estudiantes: 1,
          materias_detalle: '$materias_asignadas',
          carga_promedio_por_grupo: {
            $round: [
              { $divide: ['$total_estudiantes', { $size: '$total_grupos' }] },
              1,
            ],
          },
          nivel_carga: {
            $switch: {
              branches: [
                {
                  case: { $gte: [{ $size: '$total_grupos' }, 8] },
                  then: 'Alta',
                },
                {
                  case: { $gte: [{ $size: '$total_grupos' }, 5] },
                  then: 'Media',
                },
                {
                  case: { $lt: [{ $size: '$total_grupos' }, 5] },
                  then: 'Baja',
                },
              ],
              default: 'Normal',
            },
          },
        },
      },
      {
        $sort: { total_estudiantes: -1 },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: estadisticasGraduacionPorPrograma
// Descripción: Genera indicadores de desempeño y eficiencia por programa académico
// Propósito de negocio: Evaluación de efectividad institucional, acreditación de
//                       programas y toma de decisiones estratégicas
// Parámetros: Ninguno
// Retorna:
//   - Array de programas con indicadores académicos:
//     * codigo_programa: Código del programa
//     * nombre_programa: Nombre del programa
//     * facultad: Facultad a la que pertenece
//     * nivel: Nivel académico (Pregrado/Posgrado)
//     * total_estudiantes: Total histórico de estudiantes
//     * graduados: Cantidad de graduados
//     * activos: Estudiantes actualmente cursando
//     * retirados: Estudiantes que desertaron
//     * tasa_graduacion: Porcentaje de graduación
//     * tasa_desercion: Porcentaje de deserción
//     * promedio_graduados: Promedio académico de graduados
//     * creditos_promedio_graduados: Créditos promedio al graduarse
// Indicadores clave de calidad:
//   - Tasa de graduación > 70%: Excelente
//   - Tasa de graduación 50-70%: Buena
//   - Tasa de graduación < 50%: Requiere intervención
//   - Tasa de deserción < 20%: Aceptable
//   - Tasa de deserción > 30%: Crítico
// Pipeline de agregación:
//   1. $group: Agrupa estudiantes por programa y calcula conteos
//   2. $lookup: Obtiene información completa del programa
//   3. $project: Calcula tasas y formatea indicadores
//   4. $sort: Ordena por tasa de graduación descendente
// Casos de uso:
//   - Informes de acreditación institucional
//   - Toma de decisiones sobre continuidad de programas
//   - Asignación presupuestal basada en resultados
//   - Benchmarking entre programas
//   - Planificación estratégica institucional
// Ejemplo de uso:
//   estadisticasGraduacionPorPrograma();
// -----------------------------------------------------------------------------------
function estadisticasGraduacionPorPrograma() {
  return db.estudiantes
    .aggregate([
      {
        $group: {
          _id: '$programa.codigo',
          nombre_programa: { $first: '$programa.nombre' },
          total_estudiantes: { $sum: 1 },
          graduados: {
            $sum: { $cond: [{ $eq: ['$estado_academico', 'Graduado'] }, 1, 0] },
          },
          activos: {
            $sum: { $cond: [{ $eq: ['$estado_academico', 'Activo'] }, 1, 0] },
          },
          retirados: {
            $sum: { $cond: [{ $eq: ['$estado_academico', 'Retirado'] }, 1, 0] },
          },
          promedio_graduados: {
            $avg: {
              $cond: [
                { $eq: ['$estado_academico', 'Graduado'] },
                '$promedio_acumulado',
                null,
              ],
            },
          },
          creditos_promedio_graduados: {
            $avg: {
              $cond: [
                { $eq: ['$estado_academico', 'Graduado'] },
                '$creditos_aprobados',
                null,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'programas',
          localField: '_id',
          foreignField: 'codigo',
          as: 'info_programa',
        },
      },
      {
        $unwind: '$info_programa',
      },
      {
        $project: {
          _id: 0,
          codigo_programa: '$_id',
          nombre_programa: 1,
          facultad: '$info_programa.facultad',
          nivel: '$info_programa.nivel',
          total_estudiantes: 1,
          graduados: 1,
          activos: 1,
          retirados: 1,
          tasa_graduacion: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$graduados', '$total_estudiantes'] },
                  100,
                ],
              },
              2,
            ],
          },
          tasa_desercion: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$retirados', '$total_estudiantes'] },
                  100,
                ],
              },
              2,
            ],
          },
          promedio_graduados: { $round: ['$promedio_graduados', 2] },
          creditos_promedio_graduados: {
            $round: ['$creditos_promedio_graduados', 0],
          },
        },
      },
      {
        $sort: { tasa_graduacion: -1 },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: rankingEstudiantesPorPrograma
// Descripción: Genera ranking de excelencia académica por programa
// Propósito de negocio: Reconocimiento de mérito académico, becas, menciones de
//                       honor y promoción institucional
// Parámetros:
//   - codigoPrograma (String): Código del programa - REQUERIDO
//   - limite (Number): Cantidad de estudiantes en el ranking (default: 10)
// Retorna:
//   - Array ordenado de estudiantes destacados con:
//     * ranking: Posición en el ranking
//     * codigo: Código del estudiante
//     * nombre: Nombre completo
//     * email: Correo institucional
//     * estado_academico: Activo o Graduado
//     * semestre_actual: Semestre que cursa (si aplica)
//     * promedio_acumulado: Promedio académico
//     * creditos_aprobados: Créditos cursados
//     * reconocimiento: Tipo de distinción (Mención de Honor/Reconocimiento/Destacado)
// Criterios de ranking:
//   1. Promedio acumulado (criterio principal)
//   2. Créditos aprobados (desempate)
// Clasificación de reconocimientos:
//   - Posiciones 1-3: Mención de Honor (máxima distinción)
//   - Posiciones 4-10: Reconocimiento Académico
//   - Resto: Destacado
// Pipeline de agregación:
//   1. $match: Filtra estudiantes del programa con promedio > 0
//   2. $project: Selecciona campos relevantes
//   3. $setWindowFields: Calcula ranking usando función $rank
//   4. $sort: Ordena por ranking
//   5. $limit: Limita a top N estudiantes
// Casos de uso:
//   - Ceremonias de reconocimiento académico
//   - Asignación de becas por mérito
//   - Publicaciones institucionales de honor
//   - Selección de representantes estudiantiles
//   - Promoción y marketing institucional
// Ejemplo de uso:
//   rankingEstudiantesPorPrograma("PROG001", 10);  // Top 10 de Ingeniería de Software
//   rankingEstudiantesPorPrograma("PROG004", 5);   // Top 5 de Medicina
// -----------------------------------------------------------------------------------
function rankingEstudiantesPorPrograma(codigoPrograma, limite = 10) {
  return db.estudiantes
    .aggregate([
      {
        $match: {
          'programa.codigo': codigoPrograma,
          estado_academico: { $in: ['Activo', 'Graduado'] },
          promedio_acumulado: { $gt: 0 },
        },
      },
      {
        $project: {
          _id: 0,
          codigo: 1,
          nombre: 1,
          email: 1,
          estado_academico: 1,
          semestre_actual: 1,
          promedio_acumulado: { $round: ['$promedio_acumulado', 2] },
          creditos_aprobados: 1,
          fecha_ingreso: 1,
          fecha_graduacion: 1,
        },
      },
      {
        $setWindowFields: {
          sortBy: { promedio_acumulado: -1, creditos_aprobados: -1 },
          output: {
            ranking: {
              $rank: {},
            },
          },
        },
      },
      {
        $sort: { ranking: 1 },
      },
      {
        $limit: limite,
      },
      {
        $project: {
          ranking: 1,
          codigo: 1,
          nombre: 1,
          email: 1,
          estado_academico: 1,
          semestre_actual: 1,
          promedio_acumulado: 1,
          creditos_aprobados: 1,
          reconocimiento: {
            $switch: {
              branches: [
                { case: { $lte: ['$ranking', 3] }, then: 'Mención de Honor' },
                {
                  case: { $lte: ['$ranking', 10] },
                  then: 'Reconocimiento Académico',
                },
              ],
              default: 'Destacado',
            },
          },
        },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: analisisDesercionEstudiantil
// Descripción: Análisis multidimensional de deserción por programa y semestre
// Propósito de negocio: Identificación de momentos críticos de deserción para
//                       implementar estrategias de retención estudiantil
// Parámetros: Ninguno
// Retorna:
//   - Array de programas con análisis de deserción:
//     * codigo_programa: Código del programa
//     * nombre_programa: Nombre del programa
//     * total_estudiantes_programa: Total histórico
//     * total_retirados: Cantidad de desertores
//     * tasa_desercion: Porcentaje de deserción
//     * desercion_por_semestre: Array con detalle por semestre
//       - semestre: Número de semestre
//       - cantidad: Desertores en ese semestre
//       - promedio: Promedio al momento del retiro
//       - creditos: Créditos cursados al retiro
//     * nivel_riesgo: Clasificación del programa (Crítico/Alto/Medio/Bajo)
// Clasificación de riesgo institucional:
//   - Crítico: Tasa de deserción >= 30% (intervención urgente)
//   - Alto: Tasa de deserción >= 20% (requiere estrategias)
//   - Medio: Tasa de deserción >= 10% (monitoreo activo)
//   - Bajo: Tasa de deserción < 10% (normal)
// Patrones comunes de deserción:
//   - Semestres 1-2: Problemas de adaptación
//   - Semestres 3-4: Dificultades académicas
//   - Semestres 5-6: Factores económicos
// Pipeline de agregación:
//   1. $match: Filtra estudiantes retirados
//   2. $group (nivel 1): Agrupa por programa y semestre
//   3. $group (nivel 2): Consolida por programa
//   4. $lookup: Obtiene total de estudiantes del programa
//   5. $project: Calcula tasas y clasifica riesgo
//   6. $sort: Ordena por tasa de deserción descendente
// Casos de uso:
//   - Diseño de programas de retención estudiantil
//   - Asignación de recursos de bienestar
//   - Identificación de semestres críticos
//   - Evaluación de efectividad de estrategias
//   - Planificación de ingresos institucionales
// Ejemplo de uso:
//   analisisDesercionEstudiantil();
// -----------------------------------------------------------------------------------
function analisisDesercionEstudiantil() {
  return db.estudiantes
    .aggregate([
      {
        $match: {
          estado_academico: 'Retirado',
        },
      },
      {
        $group: {
          _id: {
            programa: '$programa.codigo',
            semestre_retiro: '$semestre_actual',
          },
          programa_nombre: { $first: '$programa.nombre' },
          total_retirados: { $sum: 1 },
          promedio_al_retiro: { $avg: '$promedio_acumulado' },
          creditos_promedio_al_retiro: { $avg: '$creditos_aprobados' },
        },
      },
      {
        $group: {
          _id: '$_id.programa',
          programa_nombre: { $first: '$programa_nombre' },
          total_retirados: { $sum: '$total_retirados' },
          por_semestre: {
            $push: {
              semestre: '$_id.semestre_retiro',
              cantidad: '$total_retirados',
              promedio: { $round: ['$promedio_al_retiro', 2] },
              creditos: { $round: ['$creditos_promedio_al_retiro', 0] },
            },
          },
          semestre_mayor_desercion: {
            $max: {
              semestre: '$_id.semestre_retiro',
              cantidad: '$total_retirados',
            },
          },
        },
      },
      {
        $lookup: {
          from: 'estudiantes',
          let: { prog_codigo: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$programa.codigo', '$$prog_codigo'] },
              },
            },
            { $count: 'total' },
          ],
          as: 'total_programa',
        },
      },
      {
        $unwind: '$total_programa',
      },
      {
        $project: {
          _id: 0,
          codigo_programa: '$_id',
          nombre_programa: '$programa_nombre',
          total_estudiantes_programa: '$total_programa.total',
          total_retirados: 1,
          tasa_desercion: {
            $round: [
              {
                $multiply: [
                  { $divide: ['$total_retirados', '$total_programa.total'] },
                  100,
                ],
              },
              2,
            ],
          },
          desercion_por_semestre: '$por_semestre',
          nivel_riesgo: {
            $switch: {
              branches: [
                {
                  case: {
                    $gte: [
                      {
                        $divide: ['$total_retirados', '$total_programa.total'],
                      },
                      0.3,
                    ],
                  },
                  then: 'Crítico',
                },
                {
                  case: {
                    $gte: [
                      {
                        $divide: ['$total_retirados', '$total_programa.total'],
                      },
                      0.2,
                    ],
                  },
                  then: 'Alto',
                },
                {
                  case: {
                    $gte: [
                      {
                        $divide: ['$total_retirados', '$total_programa.total'],
                      },
                      0.1,
                    ],
                  },
                  then: 'Medio',
                },
              ],
              default: 'Bajo',
            },
          },
        },
      },
      {
        $sort: { tasa_desercion: -1 },
      },
    ])
    .toArray();
}

// -----------------------------------------------------------------------------------
// AGREGACIÓN: reporteRendimientoAcademico
// Descripción: Dashboard ejecutivo de rendimiento académico por periodo
// Propósito de negocio: Reporte consolidado para dirección académica y toma de
//                       decisiones estratégicas institucionales
// Parámetros:
//   - periodo (String): Período académico - REQUERIDO
// Retorna:
//   - Objeto con tres secciones de análisis:
//     1. resumen_general: Indicadores globales del periodo
//     2. por_programa: Rendimiento desagregado por programa
//     3. distribucion_notas: Histograma de calificaciones
// Utiliza operador $facet para análisis paralelos:
//   - Permite generar múltiples agregaciones en una sola consulta
//   - Optimiza rendimiento al procesar datos una sola vez
//   - Facilita generación de reportes complejos
// Indicadores del resumen general:
//   - Total de inscripciones con calificación
//   - Promedio general institucional
//   - Total de aprobados y reprobados
//   - Tasa de aprobación general
// Análisis por programa:
//   - Rendimiento comparativo entre programas
//   - Identificación de programas destacados
//   - Detección de programas con dificultades
// Distribución de notas:
//   - Rangos: 0-1, 1-2, 2-3, 3-4, 4-5
//   - Permite identificar sesgo en calificaciones
//   - Valida normalidad de la distribución
// Casos de uso:
//   - Informes ejecutivos de dirección
//   - Evaluación de calidad académica institucional
//   - Comparación inter-periodos
//   - Presentaciones a consejo académico
//   - Auditorías académicas
// Ejemplo de uso:
//   reporteRendimientoAcademico("2024-1");
//   reporteRendimientoAcademico("2025-2");
// -----------------------------------------------------------------------------------
function reporteRendimientoAcademico(periodo) {
  return db.inscripciones
    .aggregate([
      {
        $match: {
          periodo: periodo,
          estado: { $in: ['Aprobado', 'Reprobado'] },
        },
      },
      {
        $facet: {
          resumen_general: [
            {
              $group: {
                _id: null,
                total_inscripciones: { $sum: 1 },
                promedio_general: { $avg: '$calificaciones.nota_final' },
                aprobados: {
                  $sum: { $cond: [{ $eq: ['$estado', 'Aprobado'] }, 1, 0] },
                },
                reprobados: {
                  $sum: { $cond: [{ $eq: ['$estado', 'Reprobado'] }, 1, 0] },
                },
              },
            },
            {
              $project: {
                _id: 0,
                total_inscripciones: 1,
                promedio_general: { $round: ['$promedio_general', 2] },
                aprobados: 1,
                reprobados: 1,
                tasa_aprobacion: {
                  $round: [
                    {
                      $multiply: [
                        { $divide: ['$aprobados', '$total_inscripciones'] },
                        100,
                      ],
                    },
                    2,
                  ],
                },
              },
            },
          ],
          por_programa: [
            {
              $group: {
                _id: '$estudiante.programa_id',
                total_inscripciones: { $sum: 1 },
                promedio: { $avg: '$calificaciones.nota_final' },
                aprobados: {
                  $sum: { $cond: [{ $eq: ['$estado', 'Aprobado'] }, 1, 0] },
                },
              },
            },
            {
              $sort: { promedio: -1 },
            },
          ],
          distribucion_notas: [
            {
              $bucket: {
                groupBy: '$calificaciones.nota_final',
                boundaries: [0, 1, 2, 3, 4, 5],
                default: 'Otro',
                output: {
                  cantidad: { $sum: 1 },
                  porcentaje: { $sum: 1 },
                },
              },
            },
          ],
        },
      },
    ])
    .toArray();
}

// ==================================================================================
// CONFIRMACIÓN DE CARGA
// ==================================================================================

print('Funciones de agregación cargadas correctamente.');
print('');
print('Funciones disponibles:');
print('  1. promedioCalificacionesPorMateria(periodo)');
print('  2. estudiantesEnRiesgo()');
print('  3. materiasMasReprobadas(limite)');
print('  4. cargaAcademicaProfesores(periodo)');
print('  5. estadisticasGraduacionPorPrograma()');
print('  6. rankingEstudiantesPorPrograma(codigoPrograma, limite)');
print('  7. analisisDesercionEstudiantil()');
print('  8. reporteRendimientoAcademico(periodo)');
print('');
print('Propósito de negocio:');
print('  - Análisis de calidad académica y rendimiento estudiantil');
print('  - Identificación temprana de estudiantes en riesgo');
print('  - Optimización de recursos docentes y administrativos');
print('  - Evaluación de efectividad institucional');
print('  - Soporte para acreditación y mejoramiento continuo');
print('');
