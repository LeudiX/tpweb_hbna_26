import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { Role } from '../src/generated/prisma/enums.js';
import { hashPassword } from '../src/auth/password.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg(process.env.DATABASE_URL!),
});

const makeId = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;

const MAP_ID = '11111111-0000-4000-8000-000000000001';
const ADMIN_ID = makeId('33333333', 1);

const categories = {
  docencia: makeId('22222222', 1),
  gastronomia: makeId('22222222', 2),
  cultura: makeId('22222222', 3),
  deporte: makeId('22222222', 4),
  servicios: makeId('22222222', 5),
  residencia: makeId('22222222', 6),
  comunidad: makeId('22222222', 7),
};

const locations = {
  biblioteca: makeId('44444444', 1),
  fti: makeId('44444444', 2),
  plaza: makeId('44444444', 3),
  cafeteria: makeId('44444444', 4),
  deportivo: makeId('44444444', 5),
  residencia76: makeId('44444444', 6),
  nodo: makeId('44444444', 7),
  niemeyer: makeId('44444444', 8),
};

async function main() {
  await prisma.complaint.deleteMany();
  await prisma.reaction.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.locationRequest.deleteMany();
  await prisma.event.deleteMany();
  await prisma.location.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.map.deleteMany();

  await prisma.map.create({
    data: {
      id: MAP_ID,
      name: 'Campus UCI',
      lat_min: 22.977,
      lat_max: 22.998,
      lon_min: -82.478,
      lon_max: -82.454,
    },
  });

  await prisma.category.createMany({
    data: [
      {
        id: categories.docencia,
        name: 'Docencia',
        description: 'Facultades, aulas y espacios de aprendizaje.',
        icon: 'graduation',
        color: '#4d74c9',
      },
      {
        id: categories.gastronomia,
        name: 'Gastronomía',
        description: 'Cafeterías, comedores y puntos de encuentro.',
        icon: 'coffee',
        color: '#cc864c',
      },
      {
        id: categories.cultura,
        name: 'Cultura',
        description: 'Música, arte y vida cultural en el campus.',
        icon: 'music',
        color: '#9c6bc0',
      },
      {
        id: categories.deporte,
        name: 'Deporte',
        description: 'Instalaciones y actividades deportivas.',
        icon: 'ball',
        color: '#38876c',
      },
      {
        id: categories.servicios,
        name: 'Servicios',
        description: 'Biblioteca, salud y servicios universitarios.',
        icon: 'library',
        color: '#c06571',
      },
      {
        id: categories.residencia,
        name: 'Residencias',
        description: 'Un lugar para vivir la universidad.',
        icon: 'home',
        color: '#71839a',
      },
      {
        id: categories.comunidad,
        name: 'Comunidad',
        description: 'Encuentros e iniciativas de estudiantes.',
        icon: 'users',
        color: '#b59444',
      },
    ],
  });

  await prisma.user.create({
    data: {
      id: ADMIN_ID,
      name: 'Administrador',
      email: 'admin@uci.cu',
      lapel: 'admin',
      password: await hashPassword('admin'),
      role: Role.manager,
      faculty: 'Administración',
    },
  });

  await prisma.location.createMany({
    data: [
      {
        id: locations.biblioteca,
        mapId: MAP_ID,
        categoryId: categories.servicios,
        name: 'Biblioteca Central',
        description:
          'Tu espacio para investigar, estudiar y compartir ideas. Consulta la colección de libros, encuentra una sala de lectura o prepara tu próximo proyecto con tu equipo.',
        latitude: 22.9818,
        longitude: -82.4644,
        its_official: true,
        address: 'Zona central · junto al paseo universitario',
        hours: 'Lunes a viernes · 8:00–20:00',
        visits: 0,
        art: 'library',
      },
      {
        id: locations.fti,
        mapId: MAP_ID,
        categoryId: categories.docencia,
        name: 'Facultad de Tecnologías Interactivas',
        description:
          'La casa de las ideas que se convierten en experiencias. Aulas, laboratorios y proyectos de desarrollo de tecnologías interactivas.',
        latitude: 22.9895,
        longitude: -82.4662,
        its_official: true,
        address: 'Edificio docente 4 · zona académica',
        hours: 'Lunes a viernes · 8:00–18:00',
        visits: 0,
        art: 'faculty',
      },
      {
        id: locations.plaza,
        mapId: MAP_ID,
        categoryId: categories.cultura,
        name: 'Plaza Mella',
        description:
          'Un punto de encuentro para toda la comunidad. Un espacio abierto que conecta la vida académica con los grandes momentos del campus.',
        latitude: 22.9903,
        longitude: -82.4653,
        its_official: true,
        address: 'Al norte del complejo docente',
        hours: 'Espacio abierto',
        visits: 0,
        art: 'plaza',
      },
      {
        id: locations.cafeteria,
        mapId: MAP_ID,
        categoryId: categories.gastronomia,
        name: 'Cafetería del campus',
        description:
          'Una pausa entre clases, un café con amigos y algo para recargar energías. Encuéntranos junto al complejo de comedores.',
        latitude: 22.9869,
        longitude: -82.465,
        its_official: false,
        address: 'Complejo de comedores · zona central',
        hours: 'Lunes a sábado · 7:30–19:00',
        visits: 0,
        art: 'cafe',
      },
      {
        id: locations.deportivo,
        mapId: MAP_ID,
        categoryId: categories.deporte,
        name: 'Complejo deportivo',
        description:
          'Canchas, entrenamiento y buenos encuentros. Espacios para practicar baloncesto, voleibol y mantenerte en movimiento.',
        latitude: 22.9854,
        longitude: -82.4695,
        its_official: true,
        address: 'Zona deportiva · al oeste del campus',
        hours: 'Todos los días · 7:00–21:00',
        visits: 0,
        art: 'sport',
      },
      {
        id: locations.residencia76,
        mapId: MAP_ID,
        categoryId: categories.residencia,
        name: 'Residencia 76',
        description:
          'Edificio residencial de la comunidad universitaria, próximo a las áreas de recreación y servicios.',
        latitude: 22.9809,
        longitude: -82.468,
        its_official: true,
        address: 'Zona residencial · edificio 76',
        hours: 'Acceso para residentes',
        visits: 0,
        art: 'residence',
      },
      {
        id: locations.nodo,
        mapId: MAP_ID,
        categoryId: categories.servicios,
        name: 'Nodo Central',
        description:
          'Infraestructura tecnológica y conectividad para la comunidad universitaria.',
        latitude: 22.9905,
        longitude: -82.4625,
        its_official: true,
        address: 'Zona norte · junto a Plaza Niemeyer',
        hours: 'Lunes a viernes · 8:00–17:00',
        visits: 0,
        art: 'faculty',
      },
      {
        id: locations.niemeyer,
        mapId: MAP_ID,
        categoryId: categories.cultura,
        name: 'Plaza Niemeyer',
        description:
          'Arquitectura, espacio abierto y encuentros que hacen campus. Un lugar para pasar la tarde y participar en actividades culturales.',
        latitude: 22.9923,
        longitude: -82.4648,
        its_official: true,
        address: 'Acceso norte del campus',
        hours: 'Espacio abierto',
        visits: 0,
        art: 'plaza',
      },
    ],
  });

  console.log('Datos iniciales de GeoUCI aplicados correctamente.');
  console.log('Administrador: admin / admin');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
