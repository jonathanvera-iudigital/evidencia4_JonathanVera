// ==================================================================================
// SECCIÓN 4: DEFINICIÓN DE FUNCIONES AUXILIARES PARA GENERACIÓN DE DATOS
// ==================================================================================

print('Cargando funciones auxiliares para generación de datos...');
print('');

// Función para generar números enteros aleatorios en un rango específico
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Función para generar números decimales aleatorios con precisión controlada
function randomFloat(min, max, decimals = 1) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

// Función para seleccionar un elemento aleatorio de un array
function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Función para generar fechas aleatorias entre dos fechas dadas
function randomDate(start, end) {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime())
  );
}

// Función para generar emails institucionales con formato estandarizado
function generarEmail(nombre, apellido) {
  const dominios = ['universidad.edu.co', 'unal.edu.co', 'uniantioquia.edu.co'];
  return `${nombre.toLowerCase()}.${apellido.toLowerCase()}@${randomElement(
    dominios
  )}`;
}

print('Funciones auxiliares cargadas correctamente.');
print('');

// ==================================================================================
// SECCIÓN 5: INSERCIÓN MASIVA DE DATOS DE PRUEBA
// ==================================================================================

print('Iniciando inserción de datos en las colecciones...');
print('');

// ==================================================================================
// Inserción de datos: PROGRAMAS (20 documentos)
// ==================================================================================

const facultades = [
  'Ingeniería',
  'Ciencias',
  'Artes',
  'Medicina',
  'Derecho',
  'Economía',
];
const niveles = ['Pregrado', 'Maestría', 'Doctorado', 'Técnico'];

const nombresProgramas = [
  'Ingeniería de Software',
  'Ingeniería de Sistemas',
  'Ingeniería Civil',
  'Medicina',
  'Derecho',
  'Psicología',
  'Administración de Empresas',
  'Contaduría Pública',
  'Diseño Gráfico',
  'Arquitectura',
  'Biología',
  'Química',
  'Física',
  'Matemáticas',
  'Economía',
  'Comunicación Social',
  'Ingeniería Industrial',
  'Ingeniería Electrónica',
  'Enfermería',
  'Trabajo Social',
];

let programasInsertados = [];

for (let i = 0; i < 20; i++) {
  const nivel = randomElement(niveles);
  const duracionRaw =
    nivel === 'Pregrado'
      ? randomInt(8, 10)
      : nivel === 'Maestría'
      ? randomInt(4, 6)
      : nivel === 'Doctorado'
      ? randomInt(6, 10)
      : randomInt(4, 6);

  const programa = {
    codigo: `PROG${String(i + 1).padStart(3, '0')}`,
    nombre: nombresProgramas[i],
    facultad: randomElement(facultades),
    duracion_semestres: NumberInt(duracionRaw),
    creditos_totales: NumberInt(duracionRaw * randomInt(16, 20)),
    nivel: nivel,
    requisitos_grado: {
      promedio_minimo: randomFloat(3.0, 3.5, 1),
      trabajo_grado: Math.random() > 0.5,
      practica_profesional: Math.random() > 0.3,
    },
    plan_estudios: [],
    fecha_creacion: randomDate(new Date(2015, 0, 1), new Date(2023, 0, 1)),
    activo: Math.random() > 0.1,
  };

  programasInsertados.push(programa);
}

db.programas.insertMany(programasInsertados);
print(`Total de programas insertados: ${programasInsertados.length}`);

const programasIds = db.programas.find().toArray();

// ==================================================================================
// Inserción de datos: MATERIAS (25 documentos)
// ==================================================================================

const tiposMaterias = ['Obligatoria', 'Electiva', 'Fundamental', 'Optativa'];
const prefijos = [
  'MAT',
  'FIS',
  'QUI',
  'BIO',
  'ING',
  'SIS',
  'ADM',
  'DER',
  'MED',
  'ARQ',
];

const nombresMaterias = [
  'Cálculo Diferencial',
  'Álgebra Lineal',
  'Física I',
  'Química General',
  'Programación I',
  'Bases de Datos I',
  'Estructuras de Datos',
  'Algoritmos',
  'Sistemas Operativos',
  'Redes de Computadores',
  'Ingeniería de Software I',
  'Arquitectura de Software',
  'Desarrollo Web',
  'Inteligencia Artificial',
  'Machine Learning',
  'Seguridad Informática',
  'Gestión de Proyectos',
  'Emprendimiento',
  'Ética Profesional',
  'Inglés I',
  'Constitución Política',
  'Economía General',
  'Estadística',
  'Investigación de Operaciones',
  'Gestión de la Calidad',
];

let materiasInsertadas = [];

for (let i = 0; i < 25; i++) {
  const materia = {
    codigo: `${randomElement(prefijos)}${randomInt(100, 599)}`,
    nombre: nombresMaterias[i],
    creditos: NumberInt(randomInt(2, 4)),
    tipo: randomElement(tiposMaterias),
    horas_semanales: {
      teoricas: NumberInt(randomInt(2, 4)),
      practicas: NumberInt(randomInt(0, 3)),
      laboratorio: NumberInt(randomInt(0, 2)),
    },
    prerequisitos: [],
    correquisitos: [],
    programas_asociados: [
      {
        programa_id: randomElement(programasIds)._id,
        programa_nombre: randomElement(programasIds).nombre,
      },
    ],
    contenido_programatico: {
      descripcion: `Materia fundamental que aborda los conceptos de ${nombresMaterias[i]}`,
      objetivos: [
        'Comprender los fundamentos teóricos',
        'Aplicar conocimientos en contextos prácticos',
        'Desarrollar habilidades de análisis crítico',
      ],
      temas: [
        {
          unidad: NumberInt(1),
          titulo: 'Introducción y Fundamentos',
          subtemas: ['Conceptos básicos', 'Historia', 'Aplicaciones'],
        },
        {
          unidad: NumberInt(2),
          titulo: 'Desarrollo Teórico',
          subtemas: ['Teoría avanzada', 'Metodologías', 'Casos de estudio'],
        },
      ],
      bibliografia: [
        `Libro de ${nombresMaterias[i]} - Editorial Académica`,
        'Fundamentos Teóricos - McGraw Hill',
      ],
    },
    activa: Math.random() > 0.05,
  };

  materiasInsertadas.push(materia);
}

db.materias.insertMany(materiasInsertadas);
print(`Total de materias insertadas: ${materiasInsertadas.length}`);

// Actualización de prerequisitos entre materias
const materiasIds = db.materias.find().toArray();
for (let i = 5; i < Math.min(materiasIds.length, 15); i++) {
  const numPrerequisitos = randomInt(1, 2);
  const prerequisitos = [];
  for (let j = 0; j < numPrerequisitos; j++) {
    const prereqIndex = randomInt(0, i - 1);
    const prereqId = materiasIds[prereqIndex]._id;
    if (!prerequisitos.some(p => p.equals(prereqId))) {
      prerequisitos.push(prereqId);
    }
  }

  db.materias.updateOne(
    { _id: materiasIds[i]._id },
    { $set: { prerequisitos: prerequisitos } }
  );
}

print('Prerequisitos actualizados correctamente.');

// ==================================================================================
// Inserción de datos: PROFESORES (20 documentos)
// ==================================================================================

const nombres = [
  'Carlos',
  'María',
  'Juan',
  'Ana',
  'Luis',
  'Carmen',
  'Pedro',
  'Laura',
  'Miguel',
  'Isabel',
  'José',
  'Patricia',
  'Roberto',
  'Sandra',
  'Diego',
  'Claudia',
  'Fernando',
  'Mónica',
  'Andrés',
  'Beatriz',
];

const apellidos = [
  'García',
  'Rodríguez',
  'Martínez',
  'López',
  'González',
  'Pérez',
  'Sánchez',
  'Ramírez',
  'Torres',
  'Flores',
];

const tiposVinculacion = ['Planta', 'Cátedra', 'Ocasional', 'Visitante'];
const titulosAcademicos = ['Licenciado', 'Especialista', 'Magister', 'Doctor'];
const especialidades = [
  'Bases de Datos',
  'Programación',
  'Inteligencia Artificial',
  'Redes',
  'Seguridad',
  'Desarrollo Web',
];

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
let profesoresInsertados = [];

for (let i = 0; i < 20; i++) {
  const nombre = randomElement(nombres);
  const apellido = `${randomElement(apellidos)} ${randomElement(apellidos)}`;
  const nombreCompleto = `${nombre} ${apellido}`;

  const materias_asignadas = [];
  const numMaterias = randomInt(2, 4);

  for (let j = 0; j < numMaterias; j++) {
    const materia = randomElement(materiasIds);
    materias_asignadas.push({
      materia_id: materia._id,
      materia_nombre: materia.nombre,
      materia_codigo: materia.codigo,
      periodo: `${randomInt(2023, 2025)}-${randomInt(1, 2)}`,
      grupo: `G${String(randomInt(1, 3)).padStart(2, '0')}`,
    });
  }

  const horarios = [];
  for (let k = 0; k < randomInt(3, 5); k++) {
    const horaInicio = randomInt(7, 16);
    horarios.push({
      dia: randomElement(dias),
      hora_inicio: `${String(horaInicio).padStart(2, '0')}:00`,
      hora_fin: `${String(horaInicio + 2).padStart(2, '0')}:00`,
      aula: `${randomElement(['A', 'B', 'C'])}-${randomInt(100, 400)}`,
      materia_id: randomElement(materias_asignadas).materia_id,
    });
  }

  const profesor = {
    codigo: `PROF${String(i + 1).padStart(3, '0')}`,
    nombre: nombreCompleto,
    email: generarEmail(nombre, apellido.split(' ')[0]),
    tipo_vinculacion: randomElement(tiposVinculacion),
    titulo_academico: randomElement(titulosAcademicos),
    telefono: String(randomInt(3000000000, 3509999999)),
    especialidades: [
      randomElement(especialidades),
      randomElement(especialidades),
    ],
    materias_asignadas: materias_asignadas,
    horarios: horarios,
    fecha_ingreso: randomDate(new Date(2010, 0, 1), new Date(2024, 0, 1)),
    activo: Math.random() > 0.05,
  };

  profesoresInsertados.push(profesor);
}

db.profesores.insertMany(profesoresInsertados);
print(`Total de profesores insertados: ${profesoresInsertados.length}`);

const profesoresIds = db.profesores.find().toArray();

// ==================================================================================
// Inserción de datos: ESTUDIANTES (25 documentos)
// ==================================================================================

const nombresEstudiantes = [
  'María Fernanda',
  'Juan Camilo',
  'Ana Sofía',
  'Carlos Andrés',
  'Laura Valentina',
  'Diego Alejandro',
  'Camila Andrea',
  'Sebastián',
  'Daniela',
  'Mateo',
  'Isabella',
  'Santiago',
  'Valeria',
  'Nicolás',
  'Sara',
  'Alejandro',
  'Paula',
  'David',
  'Juliana',
  'Felipe',
  'Carolina',
  'Gabriel',
  'Natalia',
  'Esteban',
  'Gabriela',
];

const estadosAcademicos = [
  'Activo',
  'Inactivo',
  'Graduado',
  'Retirado',
  'Suspendido',
];
let estudiantesInsertados = [];

for (let i = 0; i < 25; i++) {
  const nombreEstudiante = nombresEstudiantes[i];
  const apellido = `${randomElement(apellidos)} ${randomElement(apellidos)}`;
  const nombreCompleto = `${nombreEstudiante} ${apellido}`;
  const programa = randomElement(programasIds);
  const semestreActual = randomInt(1, 8);
  const estado = i < 22 ? 'Activo' : randomElement(estadosAcademicos);

  const historial_academico = [];

  // Generación de historial académico por periodos
  for (let p = 0; p < semestreActual; p++) {
    const year = 2020 + Math.floor(p / 2);
    const periodo = `${year}-${(p % 2) + 1}`;
    const numMateriasEnPeriodo = randomInt(4, 6);
    const materiasPeriodo = [];

    for (let m = 0; m < numMateriasEnPeriodo; m++) {
      const materia = randomElement(materiasIds);
      const nota = randomFloat(2.0, 5.0, 1);

      materiasPeriodo.push({
        materia_id: materia._id,
        materia_nombre: materia.nombre,
        materia_codigo: materia.codigo,
        creditos: materia.creditos,
        nota_final: nota,
        estado: nota >= 3.0 ? 'Aprobado' : 'Reprobado',
        profesor: randomElement(profesoresIds).nombre,
      });
    }

    const notasPeriodo = materiasPeriodo.map(m => m.nota_final);
    const promedioPeriodo = parseFloat(
      (notasPeriodo.reduce((a, b) => a + b, 0) / notasPeriodo.length).toFixed(2)
    );

    historial_academico.push({
      periodo: periodo,
      promedio_periodo: promedioPeriodo,
      materias: materiasPeriodo,
    });
  }

  // Cálculo de indicadores académicos acumulados
  let totalNotas = 0;
  let countNotas = 0;
  let creditosAprobados = 0;

  historial_academico.forEach(periodo => {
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

  const estudiante = {
    codigo: `EST${String(i + 1).padStart(4, '0')}`,
    nombre: nombreCompleto,
    email: generarEmail(nombreEstudiante.split(' ')[0], apellido.split(' ')[0]),
    fecha_nacimiento: randomDate(new Date(2000, 0, 1), new Date(2006, 11, 31)),
    telefono: String(randomInt(3000000000, 3509999999)),
    programa: {
      id: programa._id,
      nombre: programa.nombre,
      codigo: programa.codigo,
    },
    semestre_actual: NumberInt(semestreActual),
    estado_academico: estado,
    promedio_acumulado: promedioAcumulado,
    creditos_aprobados: NumberInt(creditosAprobados),
    historial_academico: historial_academico,
    fecha_ingreso: randomDate(new Date(2019, 0, 1), new Date(2024, 0, 1)),
    fecha_graduacion:
      estado === 'Graduado'
        ? randomDate(new Date(2023, 0, 1), new Date(2024, 11, 31))
        : null,
  };

  estudiantesInsertados.push(estudiante);
}

db.estudiantes.insertMany(estudiantesInsertados);
print(`Total de estudiantes insertados: ${estudiantesInsertados.length}`);

const estudiantesIds = db.estudiantes.find().toArray();

// ==================================================================================
// Inserción de datos: INSCRIPCIONES (30 documentos)
// ==================================================================================

let inscripcionesInsertadas = [];

for (let i = 0; i < 30; i++) {
  const estudiante = randomElement(estudiantesIds);
  const materia = randomElement(materiasIds);
  const profesor = randomElement(profesoresIds);
  const periodo = `${randomInt(2024, 2025)}-${randomInt(1, 2)}`;

  const numParciales = randomInt(2, 3);
  const parciales = [];
  for (let p = 0; p < numParciales; p++) {
    parciales.push({
      numero: NumberInt(p + 1),
      nota: randomFloat(2.0, 5.0, 1),
      porcentaje: NumberInt(30),
      fecha: randomDate(new Date(2024, 0, 1), new Date(2024, 11, 31)),
    });
  }

  const trabajos = [];
  for (let t = 0; t < randomInt(1, 3); t++) {
    trabajos.push({
      nombre: `Trabajo ${t + 1}`,
      nota: randomFloat(2.5, 5.0, 1),
      porcentaje: NumberInt(10),
    });
  }

  const notaFinal = randomFloat(2.5, 5.0, 1);

  const inscripcion = {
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
    profesor: {
      id: profesor._id,
      codigo: profesor.codigo,
      nombre: profesor.nombre,
    },
    grupo: `G${String(randomInt(1, 3)).padStart(2, '0')}`,
    horario: [
      {
        dia: randomElement(dias),
        hora_inicio: '08:00',
        hora_fin: '10:00',
        aula: `${randomElement(['A', 'B', 'C'])}-${randomInt(100, 400)}`,
      },
      {
        dia: randomElement(
          dias.filter((d, idx) => idx !== dias.indexOf(randomElement(dias)))
        ),
        hora_inicio: '14:00',
        hora_fin: '16:00',
        aula: `${randomElement(['A', 'B', 'C'])}-${randomInt(100, 400)}`,
      },
    ],
    calificaciones: {
      parciales: parciales,
      trabajos: trabajos,
      asistencia: randomFloat(70, 100, 1),
      nota_final: notaFinal,
    },
    estado: notaFinal >= 3.0 ? 'Aprobado' : 'Reprobado',
    fecha_inscripcion: randomDate(new Date(2024, 0, 1), new Date(2024, 2, 1)),
    fecha_retiro: null,
  };

  inscripcionesInsertadas.push(inscripcion);
}

db.inscripciones.insertMany(inscripcionesInsertadas);
print(`Total de inscripciones insertadas: ${inscripcionesInsertadas.length}`);
print('');
