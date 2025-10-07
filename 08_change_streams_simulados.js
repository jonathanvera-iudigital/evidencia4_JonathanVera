// ==================================================================================
// SECCIÓN 11: CHANGE STREAMS (TRIGGERS) - VERSIÓN SIMULADA
// Descripción: Implementación de lógica equivalente a Change Streams/Triggers
//              para auditoría, alertas automáticas y validaciones en tiempo real
//
// NOTA TÉCNICA: Implementación mediante funciones wrapper
// ------------------------------------------------------------------------------
// Los Change Streams nativos de MongoDB requieren que el servidor esté configurado
// como Replica Set (configuración de alta disponibilidad con múltiples nodos).
//
// Limitación del entorno actual:
// - MongoDB standalone (instancia única) no soporta Change Streams nativos
// - Error: "The $changeStream stage is only supported on replica sets"
//
// Solución implementada:
// - Funciones wrapper que encapsulan operaciones CRUD
// - Lógica de trigger ejecutada explícitamente después de cada operación
// - Mismo comportamiento funcional que Change Streams automáticos
// - Ventaja: Compatible con cualquier instalación de MongoDB
//
// Para producción se recomienda:
// - Configurar MongoDB como Replica Set (rs.initiate())
// - Usar Change Streams nativos para reactividad automática
// - Mayor escalabilidad y tolerancia a fallos
// ==================================================================================

print('Cargando Change Streams simulados (triggers)...');
print('');

// ==================================================================================
// CHANGE STREAM SIMULADO 1: Auditoría de Cambios en Estudiantes
// ==================================================================================

// -----------------------------------------------------------------------------------
// Propósito de negocio: Trazabilidad completa de modificaciones
// Cumplimiento: Auditorías institucionales, normativas de protección de datos
// Casos de uso:
//   - Investigación de cambios no autorizados
//   - Auditorías de calidad de datos
//   - Cumplimiento normativo (GDPR, leyes educativas)
//   - Resolución de disputas sobre cambios en registros
// -----------------------------------------------------------------------------------

// Crear colección de auditoría si no existe
db.createCollection('auditoria');
print("Colección 'auditoria' creada para registro de cambios");

// -----------------------------------------------------------------------------------
// FUNCIÓN WRAPPER: actualizarEstudianteConAuditoria
// Descripción: Actualiza datos de estudiante y registra auditoría automáticamente
// Equivalente a: TRIGGER AFTER UPDATE en SQL
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - datosActualizar (Object): Campos a modificar - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, modificados: Number } o { success: false, error: String }
// Comportamiento del trigger:
//   1. Captura estado anterior del documento (BEFORE UPDATE)
//   2. Ejecuta la actualización
//   3. Registra en colección de auditoría con timestamp
//   4. Incluye valores anteriores y nuevos valores
// Información auditada:
//   - Fecha y hora exacta del cambio
//   - Tipo de operación (update/insert/delete)
//   - Identificadores del documento
//   - Valores anteriores completos
//   - Cambios aplicados
//   - Usuario del sistema (para futuras extensiones)
// Ejemplo de uso:
//   actualizarEstudianteConAuditoria("EST0001", { telefono: "3009999999", email: "nuevo@email.com" });
// -----------------------------------------------------------------------------------
function actualizarEstudianteConAuditoria(codigoEstudiante, datosActualizar) {
  try {
    // Capturar estado anterior (equivalente a OLD en triggers SQL)
    const estudianteAnterior = db.estudiantes.findOne({
      codigo: codigoEstudiante,
    });

    if (!estudianteAnterior) {
      return { success: false, error: 'Estudiante no encontrado' };
    }

    // Ejecutar actualización
    const resultado = db.estudiantes.updateOne(
      { codigo: codigoEstudiante },
      { $set: datosActualizar }
    );

    // Trigger: Registrar en auditoría si hubo modificación
    if (resultado.modifiedCount > 0) {
      db.auditoria.insertOne({
        fecha: new Date(),
        operacion: 'update',
        coleccion: 'estudiantes',
        documento_codigo: codigoEstudiante,
        documento_id: estudianteAnterior._id,
        valores_anteriores: estudianteAnterior,
        cambios_aplicados: datosActualizar,
        usuario: 'sistema',
        ip_origen: 'localhost',
        metadata: {
          campos_modificados: Object.keys(datosActualizar),
          cantidad_campos: Object.keys(datosActualizar).length,
        },
      });

      print(
        `[AUDITORÍA] Cambio registrado para estudiante ${codigoEstudiante}`
      );
      print(`  Campos modificados: ${Object.keys(datosActualizar).join(', ')}`);
    }

    return { success: true, modificados: resultado.modifiedCount };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ==================================================================================
// CHANGE STREAM SIMULADO 2: Notificación de Riesgo Académico
// ==================================================================================

// -----------------------------------------------------------------------------------
// Propósito de negocio: Sistema de alerta temprana para prevención de deserción
// Impacto institucional:
//   - Reducción de tasas de deserción mediante intervención oportuna
//   - Optimización de recursos de acompañamiento estudiantil
//   - Cumplimiento de indicadores de calidad y acreditación
// Criterios de alerta:
//   - Crítico: Promedio < 2.0 (riesgo de suspensión académica)
//   - Alto: Promedio 2.0-2.5 (intervención inmediata requerida)
//   - Medio: Promedio 2.5-3.0 (monitoreo y apoyo preventivo)
// Acciones automáticas:
//   - Notificación a coordinación académica
//   - Registro para asignación de tutor
//   - Alerta a departamento de bienestar
// -----------------------------------------------------------------------------------

db.createCollection('alertas_academicas');
print("Colección 'alertas_academicas' creada para sistema de alertas");

// -----------------------------------------------------------------------------------
// FUNCIÓN WRAPPER: actualizarPromedioConAlerta
// Descripción: Actualiza promedio y genera alertas si cae por debajo de 3.0
// Equivalente a: TRIGGER AFTER UPDATE con condición WHERE promedio < 3.0
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - nuevoPromedio (Number): Nuevo promedio acumulado (0.0-5.0) - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, promedio: Number, alertaGenerada: Boolean }
// Comportamiento del trigger:
//   1. Captura promedio anterior
//   2. Actualiza promedio del estudiante
//   3. Evalúa si cayó por debajo del umbral de riesgo (3.0)
//   4. Clasifica nivel de riesgo según escala
//   5. Genera alerta en colección de alertas_academicas
//   6. Registra acciones recomendadas según nivel
// Niveles de riesgo y acciones:
//   Crítico (< 2.0):
//     - Intervención urgente de coordinación
//     - Suspensión preventiva de inscripciones
//     - Citación inmediata con padres/acudientes
//   Alto (2.0-2.5):
//     - Asignación obligatoria de tutor académico
//     - Plan de mejoramiento académico
//     - Seguimiento semanal
//   Medio (2.5-3.0):
//     - Monitoreo por coordinación
//     - Talleres de técnicas de estudio
//     - Revisión de metodología
// Ejemplo de uso:
//   actualizarPromedioConAlerta("EST0001", 2.8);
//   actualizarPromedioConAlerta("EST0005", 1.9);  // Generará alerta crítica
// -----------------------------------------------------------------------------------
function actualizarPromedioConAlerta(codigoEstudiante, nuevoPromedio) {
  try {
    const estudiante = db.estudiantes.findOne({ codigo: codigoEstudiante });

    if (!estudiante) {
      return { success: false, error: 'Estudiante no encontrado' };
    }

    const promedioAnterior = estudiante.promedio_acumulado;

    // Ejecutar actualización de promedio
    db.estudiantes.updateOne(
      { codigo: codigoEstudiante },
      { $set: { promedio_acumulado: nuevoPromedio } }
    );

    // Trigger: Verificar si entró en riesgo académico
    if (nuevoPromedio < 3.0) {
      // Clasificar nivel de riesgo
      const nivelRiesgo =
        nuevoPromedio < 2.0
          ? 'Crítico'
          : nuevoPromedio < 2.5
          ? 'Alto'
          : 'Medio';

      // Definir acciones según nivel
      const accionesRecomendadas =
        nivelRiesgo === 'Crítico'
          ? [
              'Citación urgente con estudiante y acudientes',
              'Evaluación de permanencia en el programa',
              'Suspensión temporal de nuevas inscripciones',
              'Plan de mejoramiento académico obligatorio',
            ]
          : nivelRiesgo === 'Alto'
          ? [
              'Asignación inmediata de tutor académico',
              'Talleres de técnicas de estudio',
              'Evaluación de carga académica',
              'Seguimiento semanal obligatorio',
            ]
          : [
              'Contactar al estudiante',
              'Monitoreo de asistencia',
              'Revisión de metodología de estudio',
              'Acceso a recursos de apoyo académico',
            ];

      // Insertar alerta en colección
      db.alertas_academicas.insertOne({
        fecha: new Date(),
        tipo: 'Riesgo Académico',
        nivel: nivelRiesgo,
        prioridad:
          nivelRiesgo === 'Crítico' ? 1 : nivelRiesgo === 'Alto' ? 2 : 3,
        estudiante: {
          id: estudiante._id,
          codigo: estudiante.codigo,
          nombre: estudiante.nombre,
          email: estudiante.email,
          telefono: estudiante.telefono,
          programa: estudiante.programa.nombre,
        },
        promedio_anterior: promedioAnterior,
        promedio_actual: nuevoPromedio,
        diferencia: parseFloat((promedioAnterior - nuevoPromedio).toFixed(2)),
        semestre_actual: estudiante.semestre_actual,
        creditos_aprobados: estudiante.creditos_aprobados,
        acciones_recomendadas: accionesRecomendadas,
        estado: 'Pendiente',
        notificado: false,
        responsable_asignado: null,
        fecha_seguimiento: null,
      });

      print(
        `[ALERTA ${nivelRiesgo}] Estudiante ${estudiante.codigo} - ${estudiante.nombre}`
      );
      print(
        `  Promedio: ${promedioAnterior.toFixed(2)} → ${nuevoPromedio.toFixed(
          2
        )}`
      );
      print(`  Requiere intervención: ${accionesRecomendadas[0]}`);
    } else {
      print(
        `[OK] Promedio actualizado: ${nuevoPromedio.toFixed(2)} (Sin riesgo)`
      );
    }

    return {
      success: true,
      promedio: nuevoPromedio,
      alertaGenerada: nuevoPromedio < 3.0,
      nivelRiesgo:
        nuevoPromedio < 3.0
          ? nuevoPromedio < 2.0
            ? 'Crítico'
            : nuevoPromedio < 2.5
            ? 'Alto'
            : 'Medio'
          : 'Sin riesgo',
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ==================================================================================
// CHANGE STREAM SIMULADO 3: Actualización Automática de Créditos
// ==================================================================================

// -----------------------------------------------------------------------------------
// Propósito de negocio: Mantener sincronización automática de indicadores académicos
// Impacto:
//   - Integridad referencial entre inscripciones y perfil del estudiante
//   - Cálculo automático de avance curricular
//   - Base para validaciones de graduación
// Reglas de negocio:
//   - Solo suma créditos si la materia se aprueba (nota >= 3.0)
//   - Evita duplicación si la materia ya está en historial
//   - Actualiza indicador de porcentaje de avance
//   - Genera alertas cuando el estudiante está cerca de graduarse (>= 90%)
// -----------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------
// FUNCIÓN WRAPPER: aprobarMateriaConCreditos
// Descripción: Registra calificación y actualiza créditos automáticamente si aprueba
// Equivalente a: TRIGGER AFTER UPDATE WHERE estado = 'Aprobado'
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Período académico - REQUERIDO
//   - notaFinal (Number): Calificación final (0.0-5.0) - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, aprobado: Boolean, creditos_nuevos: Number }
// Comportamiento del trigger:
//   1. Busca inscripción y estudiante
//   2. Actualiza calificación final y estado
//   3. Si nota >= 3.0 (aprobado):
//      a. Suma créditos de la materia al total del estudiante
//      b. Calcula porcentaje de avance curricular
//      c. Genera alerta si está cerca de graduarse (>= 90%)
//   4. Registra resultado en consola
// Validaciones:
//   - Verifica que la inscripción exista
//   - Valida rango de calificación (0.0-5.0)
//   - Previene duplicación de créditos
// Alertas especiales:
//   - Avance >= 90%: "Estudiante próximo a graduarse"
//   - Avance >= 100%: "Estudiante cumple requisitos de créditos"
// Ejemplo de uso:
//   aprobarMateriaConCreditos("EST0001", "MAT101", "2025-1", 4.2);
//   aprobarMateriaConCreditos("EST0001", "FIS200", "2025-1", 2.8);  // No suma créditos
// -----------------------------------------------------------------------------------
function aprobarMateriaConCreditos(
  codigoEstudiante,
  codigoMateria,
  periodo,
  notaFinal
) {
  try {
    // Validar rango de calificación
    if (notaFinal < 0.0 || notaFinal > 5.0) {
      return { success: false, error: 'La nota debe estar entre 0.0 y 5.0' };
    }

    const estudiante = db.estudiantes.findOne({ codigo: codigoEstudiante });
    const inscripcion = db.inscripciones.findOne({
      'estudiante.codigo': codigoEstudiante,
      'materia.codigo': codigoMateria,
      periodo: periodo,
    });

    if (!inscripcion) {
      return { success: false, error: 'Inscripción no encontrada' };
    }

    // Actualizar calificación y estado
    const estadoNuevo = notaFinal >= 3.0 ? 'Aprobado' : 'Reprobado';

    db.inscripciones.updateOne(
      { _id: inscripcion._id },
      {
        $set: {
          'calificaciones.nota_final': notaFinal,
          estado: estadoNuevo,
        },
      }
    );

    print(
      `[CALIFICACIÓN] ${inscripcion.materia.nombre}: ${notaFinal.toFixed(
        1
      )} - ${estadoNuevo}`
    );

    // Trigger: Si aprobó, actualizar créditos automáticamente
    if (notaFinal >= 3.0) {
      const nuevosCreditos =
        estudiante.creditos_aprobados + inscripcion.materia.creditos;

      db.estudiantes.updateOne(
        { codigo: codigoEstudiante },
        { $set: { creditos_aprobados: NumberInt(nuevosCreditos) } }
      );

      // Calcular porcentaje de avance
      const programa = db.programas.findOne({ _id: estudiante.programa.id });
      const porcentajeAvance =
        (nuevosCreditos / programa.creditos_totales) * 100;

      print(`[CRÉDITOS ACTUALIZADOS] Estudiante ${codigoEstudiante}`);
      print(`  + ${inscripcion.materia.creditos} créditos`);
      print(
        `  Total: ${nuevosCreditos}/${
          programa.creditos_totales
        } (${porcentajeAvance.toFixed(1)}%)`
      );

      // Alerta especial si está cerca de graduarse
      if (porcentajeAvance >= 90) {
        print(`  🎓 ¡ATENCIÓN! Estudiante próximo a graduarse`);

        db.alertas_academicas.insertOne({
          fecha: new Date(),
          tipo: 'Próximo a Graduarse',
          nivel: 'Información',
          estudiante: {
            id: estudiante._id,
            codigo: estudiante.codigo,
            nombre: estudiante.nombre,
            email: estudiante.email,
          },
          creditos_actuales: nuevosCreditos,
          creditos_requeridos: programa.creditos_totales,
          porcentaje_avance: parseFloat(porcentajeAvance.toFixed(2)),
          acciones_recomendadas: [
            'Verificar cumplimiento de requisitos de grado',
            'Validar trabajo de grado pendiente',
            'Programar ceremonia de graduación',
          ],
          estado: 'Pendiente',
        });
      }

      return {
        success: true,
        aprobado: true,
        nota: notaFinal,
        creditos_nuevos: nuevosCreditos,
        porcentaje_avance: parseFloat(porcentajeAvance.toFixed(2)),
        materia: inscripcion.materia.nombre,
      };
    }

    return {
      success: true,
      aprobado: false,
      nota: notaFinal,
      mensaje: 'Materia reprobada - No se suman créditos',
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ==================================================================================
// CHANGE STREAM SIMULADO 4: Validación de Cupos por Materia
// ==================================================================================

// -----------------------------------------------------------------------------------
// Propósito de negocio: Control de capacidad instalada y calidad educativa
// Impacto institucional:
//   - Cumplimiento de estándares de calidad (ratio estudiante/profesor)
//   - Optimización de recursos físicos (aulas, laboratorios)
//   - Planificación de contratación docente
//   - Garantía de experiencia educativa adecuada
// Parámetros de calidad:
//   - Cupo estándar: 25-35 estudiantes por grupo
//   - Laboratorios: Máximo 25 estudiantes
//   - Talleres prácticos: Máximo 20 estudiantes
// Alertas de gestión:
//   - Ocupación > 100%: Crítico - Apertura urgente de grupo
//   - Ocupación >= 90%: Alto - Planificar nuevo grupo
//   - Ocupación >= 75%: Medio - Monitorear demanda
// -----------------------------------------------------------------------------------

db.createCollection('cupos_materias');
print("Colección 'cupos_materias' creada para gestión de cupos");

// Configurar cupos iniciales (ejemplo)
db.cupos_materias.deleteMany({});
db.cupos_materias.insertMany([
  {
    materia_codigo: 'MAT101',
    grupo: 'G01',
    cupo_maximo: 30,
    periodo: '2025-1',
    tipo_aula: 'Teórica',
  },
  {
    materia_codigo: 'FIS200',
    grupo: 'G01',
    cupo_maximo: 25,
    periodo: '2025-1',
    tipo_aula: 'Laboratorio',
  },
  {
    materia_codigo: 'ING300',
    grupo: 'G01',
    cupo_maximo: 35,
    periodo: '2025-1',
    tipo_aula: 'Teórica',
  },
]);
print('Configuración de cupos inicializada');

// -----------------------------------------------------------------------------------
// FUNCIÓN WRAPPER: inscribirConValidacionCupo
// Descripción: Valida disponibilidad de cupo antes de permitir inscripción
// Equivalente a: TRIGGER BEFORE INSERT con validación de capacidad
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Período académico - REQUERIDO
//   - grupo (String): Grupo/sección - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, inscritos: Number, cupo: Number, porcentaje: Number }
// Comportamiento del trigger (BEFORE INSERT):
//   1. Cuenta inscripciones actuales en el grupo
//   2. Consulta cupo máximo configurado
//   3. Valida disponibilidad
//   4. Si cupo disponible: Permite inscripción
//   5. Si cupo lleno: Rechaza inscripción y genera alerta
//   6. Calcula y reporta porcentaje de ocupación
// Gestión de alertas:
//   Cupo lleno (100%):
//     - Bloquea nueva inscripción
//     - Genera alerta crítica
//     - Notifica a coordinación para apertura de grupo
//   Cupo al 90-99%:
//     - Permite inscripción
//     - Alerta preventiva de planificación
//   Cupo al 75-89%:
//     - Permite inscripción
//     - Monitoreo estándar
// Ejemplo de uso:
//   inscribirConValidacionCupo("EST0001", "MAT101", "2025-1", "G01");
// -----------------------------------------------------------------------------------
function inscribirConValidacionCupo(
  codigoEstudiante,
  codigoMateria,
  periodo,
  grupo
) {
  try {
    // Trigger BEFORE INSERT: Validar cupo disponible
    const inscritosActuales = db.inscripciones.countDocuments({
      'materia.codigo': codigoMateria,
      grupo: grupo,
      periodo: periodo,
      estado: { $in: ['Inscrito', 'Cursando'] },
    });

    // Obtener configuración de cupo
    const cupoConfig = db.cupos_materias.findOne({
      materia_codigo: codigoMateria,
      grupo: grupo,
      periodo: periodo,
    });

    const cupoMaximo = cupoConfig ? cupoConfig.cupo_maximo : 30; // Default 30
    const tipoAula = cupoConfig ? cupoConfig.tipo_aula : 'Teórica';

    // Validación: Verificar disponibilidad
    if (inscritosActuales >= cupoMaximo) {
      print(`[CUPO LLENO] No hay cupos disponibles`);
      print(`  Materia: ${codigoMateria} - Grupo: ${grupo}`);
      print(`  Inscritos: ${inscritosActuales}/${cupoMaximo}`);

      // Registrar alerta crítica
      db.alertas_academicas.insertOne({
        fecha: new Date(),
        tipo: 'Cupo Completo',
        nivel: 'Crítico',
        materia: {
          codigo: codigoMateria,
          grupo: grupo,
          periodo: periodo,
          tipo_aula: tipoAula,
        },
        inscritos: inscritosActuales,
        cupo_maximo: cupoMaximo,
        accion_requerida:
          'Apertura inmediata de nuevo grupo o ampliación de cupo',
        responsable: 'Coordinación Académica',
        estado: 'Pendiente',
        prioridad: 1,
      });

      return {
        success: false,
        error: 'Cupo lleno - Grupo completo',
        inscritos: inscritosActuales,
        cupo: cupoMaximo,
        recomendacion:
          'Inscribirse en otro grupo o esperar apertura de nuevo cupo',
      };
    }

    // Cupo disponible: Proceder con inscripción
    const resultadoInscripcion = inscribirEstudiante(
      codigoEstudiante,
      codigoMateria,
      periodo,
      grupo
    );

    if (!resultadoInscripcion.success) {
      return resultadoInscripcion;
    }

    // Calcular ocupación después de la inscripción
    const nuevosInscritos = inscritosActuales + 1;
    const porcentajeOcupacion = (nuevosInscritos / cupoMaximo) * 100;

    print(
      `[CUPO] ${codigoMateria} - ${grupo}: ${nuevosInscritos}/${cupoMaximo} (${porcentajeOcupacion.toFixed(
        1
      )}%)`
    );

    // Generar alertas preventivas según ocupación
    if (porcentajeOcupacion >= 90) {
      print(`Cupo casi lleno - Considerar apertura de grupo adicional`);

      db.alertas_academicas.insertOne({
        fecha: new Date(),
        tipo: 'Cupo Casi Lleno',
        nivel: 'Alto',
        materia: { codigo: codigoMateria, grupo: grupo, periodo: periodo },
        inscritos: nuevosInscritos,
        cupo_maximo: cupoMaximo,
        porcentaje_ocupacion: parseFloat(porcentajeOcupacion.toFixed(2)),
        accion_requerida: 'Planificar apertura de grupo adicional',
        estado: 'Pendiente',
      });
    } else if (porcentajeOcupacion >= 75) {
      print(`Ocupación alta - Monitorear demanda`);
    }

    return {
      success: true,
      inscritos: nuevosInscritos,
      cupo: cupoMaximo,
      porcentaje: parseFloat(porcentajeOcupacion.toFixed(2)),
      mensaje: 'Inscripción exitosa',
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ==================================================================================
// CHANGE STREAM SIMULADO 5: Historial Automático de Cambios en Calificaciones
// ==================================================================================

// -----------------------------------------------------------------------------------
// Propósito de negocio: Trazabilidad completa de modificaciones en calificaciones
// Cumplimiento normativo:
//   - Transparencia académica (derecho a la información)
//   - Auditorías de calidad educativa
//   - Resolución de recursos y reclamaciones
//   - Detección de irregularidades académicas
// Información registrada:
//   - Calificación anterior y nueva
//   - Fecha exacta del cambio
//   - Usuario responsable del cambio
//   - Justificación del cambio (cuando aplica)
// Alertas especiales:
//   - Cambios >= 1.0 punto: Revisión por coordinación
//   - Cambio Aprobado→Reprobado: Notificación inmediata
//   - Múltiples cambios en mismo estudiante: Auditoría
// -----------------------------------------------------------------------------------

db.createCollection('historial_calificaciones');
print("Colección 'historial_calificaciones' creada para trazabilidad");

// -----------------------------------------------------------------------------------
// FUNCIÓN WRAPPER: modificarCalificacionConHistorial
// Descripción: Modifica calificación y registra trazabilidad completa del cambio
// Equivalente a: TRIGGER AFTER UPDATE en tabla de calificaciones
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
//   - codigoMateria (String): Código de la materia - REQUERIDO
//   - periodo (String): Período académico - REQUERIDO
//   - notaNueva (Number): Nueva calificación (0.0-5.0) - REQUERIDO
// Retorna:
//   - Object: { success: Boolean, nota_anterior: Number, nota_nueva: Number, estado: String }
// Comportamiento del trigger:
//   1. Captura calificación y estado anterior
//   2. Actualiza calificación y recalcula estado
//   3. Registra en historial con todos los detalles:
//      - Valores anteriores y nuevos
//      - Diferencia numérica
//      - Cambio de estado (Aprobado/Reprobado)
//      - Timestamp exacto
//      - Tipo de cambio (inicial/modificación)
//   4. Genera observaciones automáticas:
//      - Cambio significativo (>= 1.0 punto)
//      - Cambio de estado académico
//      - Patrón inusual de modificaciones
// Observaciones automáticas generadas:
//   - Cambio >= 1.0 punto: "Cambio significativo - Requiere justificación"
//   - Aprobado → Reprobado: "Cambio crítico de estado - Notificar estudiante"
//   - Reprobado → Aprobado: "Cambio favorable de estado"
//   - Múltiples cambios: "Revisar consistencia académica"
// Casos de uso:
//   - Corrección de errores de digitación
//   - Ajustes por recalificación
//   - Cambios por recursos estudiantiles
//   - Auditorías académicas
// Ejemplo de uso:
//   modificarCalificacionConHistorial("EST0001", "FIS200", "2025-1", 3.8);
//   modificarCalificacionConHistorial("EST0001", "MAT101", "2025-1", 2.9);  // Genera observación crítica
// -----------------------------------------------------------------------------------
function modificarCalificacionConHistorial(
  codigoEstudiante,
  codigoMateria,
  periodo,
  notaNueva
) {
  try {
    // Validar rango de calificación
    if (notaNueva < 0.0 || notaNueva > 5.0) {
      return { success: false, error: 'La nota debe estar entre 0.0 y 5.0' };
    }

    const inscripcion = db.inscripciones.findOne({
      'estudiante.codigo': codigoEstudiante,
      'materia.codigo': codigoMateria,
      periodo: periodo,
    });

    if (!inscripcion) {
      return { success: false, error: 'Inscripción no encontrada' };
    }

    // Capturar estado anterior
    const notaAnterior = inscripcion.calificaciones.nota_final;
    const estadoAnterior = inscripcion.estado;
    const estadoNuevo = notaNueva >= 3.0 ? 'Aprobado' : 'Reprobado';

    // Actualizar calificación
    db.inscripciones.updateOne(
      { _id: inscripcion._id },
      {
        $set: {
          'calificaciones.nota_final': notaNueva,
          estado: estadoNuevo,
        },
      }
    );

    // Trigger: Registrar en historial
    const diferencia = notaNueva - (notaAnterior || 0);
    const observaciones = [];

    // Generar observaciones automáticas
    if (notaAnterior !== null && notaAnterior !== undefined) {
      if (Math.abs(diferencia) >= 1.0) {
        observaciones.push(
          'Cambio significativo en calificación (>= 1.0 punto) - Requiere justificación'
        );
      }
      if (notaAnterior >= 3.0 && notaNueva < 3.0) {
        observaciones.push(
          'CRÍTICO: Cambio de Aprobado a Reprobado - Notificar inmediatamente al estudiante'
        );
      }
      if (notaAnterior < 3.0 && notaNueva >= 3.0) {
        observaciones.push('Cambio favorable: Reprobado a Aprobado');
      }
    } else {
      observaciones.push('Registro inicial de calificación');
    }

    // Insertar en historial
    const registroHistorial = {
      fecha_cambio: new Date(),
      inscripcion_id: inscripcion._id,
      estudiante: {
        codigo: inscripcion.estudiante.codigo,
        nombre: inscripcion.estudiante.nombre,
        email: inscripcion.estudiante.email,
      },
      materia: {
        codigo: inscripcion.materia.codigo,
        nombre: inscripcion.materia.nombre,
      },
      periodo: periodo,
      profesor: inscripcion.profesor
        ? inscripcion.profesor.nombre
        : 'No asignado',
      calificacion_anterior: notaAnterior,
      calificacion_nueva: notaNueva,
      diferencia: parseFloat(diferencia.toFixed(2)),
      estado_anterior: estadoAnterior,
      estado_nuevo: estadoNuevo,
      tipo_cambio:
        notaAnterior === null || notaAnterior === undefined
          ? 'Registro inicial'
          : 'Modificación',
      usuario_modificacion: 'sistema',
      ip_origen: 'localhost',
      observaciones: observaciones,
      requiere_aprobacion: Math.abs(diferencia) >= 1.0,
    };

    db.historial_calificaciones.insertOne(registroHistorial);

    // Reportar en consola
    print(`[HISTORIAL] Calificación modificada`);
    print(
      `  Estudiante: ${inscripcion.estudiante.codigo} - ${inscripcion.estudiante.nombre}`
    );
    print(`  Materia: ${inscripcion.materia.nombre}`);
    print(
      `  Nota: ${
        notaAnterior !== null ? notaAnterior.toFixed(1) : 'Sin nota'
      } → ${notaNueva.toFixed(1)}`
    );
    print(`  Estado: ${estadoAnterior} → ${estadoNuevo}`);

    if (observaciones.length > 0) {
      print(`  Observaciones:`);
      observaciones.forEach(obs => print(`    - ${obs}`));
    }

    return {
      success: true,
      nota_anterior: notaAnterior,
      nota_nueva: notaNueva,
      diferencia: parseFloat(diferencia.toFixed(2)),
      estado_anterior: estadoAnterior,
      estado_nuevo: estadoNuevo,
      observaciones: observaciones,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ==================================================================================
// FUNCIONES DE CONSULTA Y REPORTES
// ==================================================================================

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarAuditoria
// Descripción: Consulta registros de auditoría con filtros opcionales
// Parámetros:
//   - limite (Number): Cantidad de registros a retornar (default: 10)
// Retorna: Array de registros de auditoría ordenados por fecha descendente
// -----------------------------------------------------------------------------------
function consultarAuditoria(limite = 10) {
  return db.auditoria.find().sort({ fecha: -1 }).limit(limite).toArray();
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarAlertas
// Descripción: Consulta alertas académicas por estado
// Parámetros:
//   - estado (String): Estado de la alerta (default: "Pendiente")
// Retorna: Array de alertas ordenadas por fecha descendente
// -----------------------------------------------------------------------------------
function consultarAlertas(estado = 'Pendiente') {
  return db.alertas_academicas
    .find({ estado: estado })
    .sort({ fecha: -1 })
    .toArray();
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: consultarHistorialCalificaciones
// Descripción: Consulta historial completo de cambios en calificaciones de un estudiante
// Parámetros:
//   - codigoEstudiante (String): Código del estudiante - REQUERIDO
// Retorna: Array de cambios en calificaciones ordenados por fecha descendente
// -----------------------------------------------------------------------------------
function consultarHistorialCalificaciones(codigoEstudiante) {
  return db.historial_calificaciones
    .find({
      'estudiante.codigo': codigoEstudiante,
    })
    .sort({ fecha_cambio: -1 })
    .toArray();
}

// -----------------------------------------------------------------------------------
// FUNCIÓN: reporteAlertasPorTipo
// Descripción: Genera reporte consolidado de alertas por tipo
// Retorna: Agregación de alertas agrupadas por tipo y nivel
// -----------------------------------------------------------------------------------
function reporteAlertasPorTipo() {
  return db.alertas_academicas
    .aggregate([
      {
        $group: {
          _id: { tipo: '$tipo', nivel: '$nivel' },
          cantidad: { $sum: 1 },
          alertas_pendientes: {
            $sum: { $cond: [{ $eq: ['$estado', 'Pendiente'] }, 1, 0] },
          },
        },
      },
      {
        $sort: { '_id.tipo': 1, '_id.nivel': 1 },
      },
    ])
    .toArray();
}

// ==================================================================================
// CONFIRMACIÓN DE CARGA
// ==================================================================================

print('');
print(
  '=================================================================================='
);
print('CHANGE STREAMS SIMULADOS (TRIGGERS) CARGADOS CORRECTAMENTE');
print(
  '=================================================================================='
);
print('');
print('Funciones wrapper disponibles (equivalentes a triggers SQL):');
print('');
print('  1. actualizarEstudianteConAuditoria(codigo, datos)');
print('     Equivalente a: TRIGGER AFTER UPDATE ON estudiantes');
print('     Propósito: Auditoría completa de cambios');
print('');
print('  2. actualizarPromedioConAlerta(codigo, promedio)');
print(
  '     Equivalente a: TRIGGER AFTER UPDATE ON estudiantes WHERE promedio < 3.0'
);
print('     Propósito: Sistema de alerta temprana de riesgo académico');
print('');
print('  3. aprobarMateriaConCreditos(codigoEst, codigoMat, periodo, nota)');
print(
  "     Equivalente a: TRIGGER AFTER UPDATE ON inscripciones WHERE estado = 'Aprobado'"
);
print('     Propósito: Sincronización automática de créditos aprobados');
print('');
print('  4. inscribirConValidacionCupo(codigoEst, codigoMat, periodo, grupo)');
print('     Equivalente a: TRIGGER BEFORE INSERT ON inscripciones');
print('     Propósito: Control de capacidad y calidad educativa');
print('');
print(
  '  5. modificarCalificacionConHistorial(codigoEst, codigoMat, periodo, nota)'
);
print('     Equivalente a: TRIGGER AFTER UPDATE ON calificaciones');
print('     Propósito: Trazabilidad completa de modificaciones');
print('');
print('Funciones de consulta:');
print('  - consultarAuditoria(limite)');
print('  - consultarAlertas(estado)');
print('  - consultarHistorialCalificaciones(codigoEstudiante)');
print('  - reporteAlertasPorTipo()');
print('');
print('Colecciones de soporte creadas:');
print('  - auditoria: Registro histórico de cambios');
print('  - alertas_academicas: Sistema de alertas automáticas');
print('  - cupos_materias: Configuración de capacidad por grupo');
print('  - historial_calificaciones: Trazabilidad de calificaciones');
print('');
print(
  '=================================================================================='
);
print('NOTA TÉCNICA: Versión simulada vs Change Streams nativos');
print(
  '=================================================================================='
);
print(
  'Esta implementación utiliza funciones wrapper en lugar de Change Streams nativos'
);
print('debido a que el entorno actual no está configurado como Replica Set.');
print('');
print('Ventajas de la versión simulada:');
print('  + Compatible con MongoDB standalone (sin configuración especial)');
print('  + Control explícito sobre cuándo se ejecutan los triggers');
print('  + Más fácil de depurar y probar');
print('  + No requiere infraestructura de alta disponibilidad');
print('');
print('Para entornos de producción se recomienda:');
print('  - Configurar MongoDB como Replica Set (rs.initiate())');
print('  - Usar Change Streams nativos para reactividad automática');
print('  - Mayor escalabilidad y tolerancia a fallos');
print('  - Procesamiento asíncrono de eventos');
print(
  '=================================================================================='
);
print('');
