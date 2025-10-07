// ==================================================================================
// SECCIÓN 7: VERIFICACIÓN Y REPORTE FINAL
// ==================================================================================

print(
  '=================================================================================='
);
print('REPORTE FINAL - SISTEMA DE GESTIÓN ACADÉMICA');
print(
  '=================================================================================='
);
print('');
print('RESUMEN DE DOCUMENTOS INSERTADOS POR COLECCIÓN:');
print('');
print(`  Programas Académicos:    ${db.programas.countDocuments()} documentos`);
print(`  Materias del Catálogo:   ${db.materias.countDocuments()} documentos`);
print(
  `  Profesores Registrados:  ${db.profesores.countDocuments()} documentos`
);
print(
  `  Estudiantes Activos:     ${db.estudiantes.countDocuments()} documentos`
);
print(
  `  Inscripciones Totales:   ${db.inscripciones.countDocuments()} documentos`
);
print('');
print(
  '=================================================================================='
);
print('ESTADO: Base de datos configurada exitosamente');
print(
  '=================================================================================='
);
print('');
