// los 10 pokemones q pueden salir en un sorteo ;)
// stats base, en este orden: vida, ataque, defensa, at. especial, def. especial, velocidad
const POKEMONES = [
  { id: 'mewtwo',   nombre: 'Mewtwo',   tipos: ['Psíquico'], stats: [106, 110, 90, 154, 90, 130],           texto: 'Pega fortísimo con ataques especiales y además es muy rápido.' },
  { id: 'rayquaza', nombre: 'Rayquaza', tipos: ['Dragón', 'Volador'], stats: [105, 150, 90, 150, 90, 95],  texto: 'Un atacante brutal, sirve tanto con golpes físicos como especiales.' },
  { id: 'arceus',   nombre: 'Arceus',   tipos: ['Normal'], stats: [120, 120, 120, 120, 120, 120],             texto: 'Muy parejo en todo. Según la tabla que lleve puede cambiar de tipo.' },
  { id: 'kyogre',   nombre: 'Kyogre',   tipos: ['Agua'], stats: [100, 100, 90, 150, 140, 90],               texto: 'Gran atacante especial, hace llover y potencia sus ataques de agua.' },
  { id: 'groudon',  nombre: 'Groudon',  tipos: ['Tierra'], stats: [100, 150, 140, 100, 90, 90],             texto: 'Fuerte y duro. Trae sol, que le baja el daño a los ataques de agua.' },
  { id: 'giratina', nombre: 'Giratina', tipos: ['Fantasma', 'Dragón'], stats: [150, 100, 120, 100, 120, 90], texto: 'Aguanta muchísimo, ideal para peleas largas.' },
  { id: 'dialga',   nombre: 'Dialga',   tipos: ['Acero', 'Dragón'], stats: [100, 120, 120, 150, 100, 90],    texto: 'Muy buena combinación de tipos, con pocas debilidades.' },
  { id: 'palkia',   nombre: 'Palkia',   tipos: ['Agua', 'Dragón'], stats: [90, 120, 100, 150, 120, 100],     texto: 'Gran atacante especial. Sus únicas debilidades son hada y dragón.' },
  { id: 'zacian',   nombre: 'Zacian',   tipos: ['Hada'], stats: [92, 120, 115, 80, 115, 138],               texto: 'Atacante físico rapidísimo, pega muy fuerte.' },
  { id: 'necrozma', nombre: 'Necrozma', tipos: ['Psíquico'], stats: [97, 107, 101, 127, 89, 79],           texto: 'Pega muy bien y tiene formas fusionadas todavía más fuertes.' }
];
