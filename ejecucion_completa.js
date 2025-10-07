// ==================================================================================
// SCRIPT MAESTRO - SISTEMA ACADÉMICO MONGODB
// Ejecuta todos los módulos en orden correcto
// ==================================================================================

print(
  '=================================================================================='
);
print('INICIANDO CONFIGURACIÓN COMPLETA DEL SISTEMA ACADÉMICO');
print(
  '=================================================================================='
);
print('');

// MÓDULO 1: Configuración Inicial
print('>>> Ejecutando: 01_configuracion_inicial.js');
load('01_configuracion_inicial.js');
print('');

// MÓDULO 2: Datos de Prueba
print('>>> Ejecutando: 02_datos_prueba.js');
load('02_datos_prueba.js');
print('');

// MÓDULO 3: Validaciones Adicionales
print('>>> Ejecutando: 03_validaciones_adicionales.js');
load('03_validaciones_adicionales.js');
print('');

// MÓDULO 4: Reporte Inicial
print('>>> Ejecutando: 04_reporte_inicial.js');
load('04_reporte_inicial.js');
print('');

// MÓDULO 5: Funciones CRUD
print('>>> Ejecutando: 05_funciones_crud.js');
load('05_funciones_crud.js');
print('');

// MÓDULO 6: Transacciones
print('>>> Ejecutando: 06_transacciones.js');
load('06_transacciones.js');
print('');

// MÓDULO 7: Funciones de Agregación
print('>>> Ejecutando: 07_funciones_agregacion.js');
load('07_funciones_agregacion.js');
print('');

// MÓDULO 8: Change Streams Simulados
print('>>> Ejecutando: 08_change_streams_simulados.js');
load('08_change_streams_simulados.js');
print('');

print(
  '=================================================================================='
);
print('CONFIGURACIÓN COMPLETA FINALIZADA');
print(
  '=================================================================================='
);
print('');
print('El sistema académico está listo para usar.');
print('Consulta README.md para ver todas las funciones disponibles.');
print('');
