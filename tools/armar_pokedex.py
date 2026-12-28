# arma assets/pokedex/ a partir de los archivos de Cobblemon.
# uso: python armar_pokedex.py <carpeta resources de cobblemon> <carpeta de salida>
import json, os, re, sys, glob, shutil
from PIL import Image

RES, OUT = sys.argv[1], sys.argv[2]
A = os.path.join(RES, 'assets/cobblemon')
B = os.path.join(A, 'bedrock/pokemon')
D = os.path.join(RES, 'data/cobblemon')

def leer(f):
    with open(f, encoding='utf-8-sig') as h:
        return json.load(h)

def idioma(n):
    f = os.path.join(A, 'lang', n + '.json')
    return leer(f) if os.path.exists(f) else {}

ES = [idioma('es_mx'), idioma('es_es'), idioma('en_us')]
def texto(clave, si_no=None):
    for l in ES:
        if clave in l:
            return l[clave]
    return si_no

def lindo(s):
    return s.split(':')[-1].replace('_', ' ').capitalize()

TIPOS = dict(normal='Normal', fire='Fuego', water='Agua', grass='Planta', electric='Eléctrico', ice='Hielo',
             fighting='Lucha', poison='Veneno', ground='Tierra', flying='Volador', psychic='Psíquico', bug='Bicho',
             rock='Roca', ghost='Fantasma', dragon='Dragón', dark='Siniestro', steel='Acero', fairy='Hada')
BIOMAS = dict(jungle='Jungla', forest='Bosque', plains='Llanura', desert='Desierto', ocean='Océano', mountain='Montaña',
              swamp='Pantano', taiga='Taiga', savanna='Sabana', tundra='Tundra', river='Río', beach='Playa', cave='Cueva',
              badlands='Mesa', freezing='Zona helada', freshwater='Agua dulce', overworld='Superficie', nether='Nether',
              end='End', hills='Colinas', grassland='Pradera', magical='Mágico', sky='Cielo', volcanic='Volcánico',
              spooky='Tenebroso', coast='Costa', floral='Floral', highlands='Tierras altas', mushroom='Champiñones',
              snowy_forest='Bosque nevado', warm_ocean='Océano cálido', cold_ocean='Océano frío', deep_ocean='Océano profundo')
RAREZA = {'common': 'Común', 'uncommon': 'Poco común', 'rare': 'Rara', 'ultra-rare': 'Ultra rara'}
HUEVO = dict(monster='Monstruo', water_1='Agua 1', water_2='Agua 2', water_3='Agua 3', bug='Bicho', flying='Volador',
             field='Campo', fairy='Hada', grass='Planta', human_like='Humanoide', mineral='Mineral', amorphous='Amorfo',
             ditto='Ditto', dragon='Dragón', undiscovered='Desconocido')
CRECE = dict(erratic='Errático', fast='Rápido', medium_fast='Medio rápido', medium_slow='Medio lento', slow='Lento', fluctuating='Fluctuante')
ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']

especies = {os.path.basename(f)[:-5]: leer(f) for f in glob.glob(D + '/species/**/*.json', recursive=True)}
modelos = {os.path.basename(f)[:-5]: f for f in glob.glob(B + '/models/**/*.json', recursive=True)}

resolvers = {}
for f in sorted(glob.glob(B + '/resolvers/**/*.json', recursive=True)):
    r = leer(f)
    resolvers.setdefault(r.get('species', '').split(':')[-1], []).append(r)

animaciones = {}
for f in glob.glob(B + '/animations/**/*.json', recursive=True):
    try:
        datos = leer(f).get('animations', {})
    except ValueError:
        continue
    for nombre, a in datos.items():
        partes = nombre.split('.')
        if len(partes) >= 3:
            animaciones.setdefault(partes[1], {})[partes[-1]] = a

spawns = {}
for f in glob.glob(D + '/spawn_pool_world/*.json'):
    for s in leer(f).get('spawns', []):
        if s.get('pokemon') and not s.get('condition', {}).get('isPokeSnack'):
            spawns.setdefault(s['pokemon'].split()[0], []).append(s)

def ruta_textura(t):
    if isinstance(t, dict):
        t = (t.get('frames') or [None])[0]   # las animadas: primer cuadro
    if not t:
        return None
    f = os.path.join(A, t.split(':', 1)[-1])
    return f if os.path.exists(f) else None

def aspecto(slug):
    # modelo, textura y capas del pokemon comun y del shiny
    base, shiny = {}, {}
    for r in sorted(resolvers.get(slug, []), key=lambda r: r.get('order', 0)):
        for v in r.get('variations', []):
            donde = base if not v.get('aspects') else shiny if v['aspects'] == ['shiny'] else None
            if donde is None:
                continue
            for k in ('model', 'texture', 'layers'):
                if v.get(k):
                    donde[k] = v[k]
    return base, {**base, **shiny}

def pintar(v, destino):
    f = ruta_textura(v.get('texture'))
    if not f:
        return False
    img = Image.open(f).convert('RGBA')
    for capa in v.get('layers') or []:        # llamas, ojos brillantes, etc
        c = ruta_textura(capa.get('texture'))
        if not c or capa.get('translucent') or 'alpha' in capa.get('name', ''):
            continue
        otra = Image.open(c).convert('RGBA')
        if otra.size == img.size:
            img.alpha_composite(otra)
    img.save(destino, optimize=True)
    return True

def requisito(e):
    partes = []
    for r in e.get('requirements', []):
        t = r.get('variant')
        if t == 'level': partes.append('Nivel %s' % r.get('minLevel'))
        elif t == 'friendship': partes.append('Amistad')
        elif t == 'held_item': partes.append('Con ' + lindo(str(r.get('itemCondition', 'objeto')).lstrip('#')))
        elif t == 'time_range': partes.append(dict(day='de día', night='de noche').get(r.get('range'), 'a cierta hora'))
    if e.get('variant') == 'trade': partes.insert(0, 'Intercambio')
    if e.get('variant') == 'item_interact':
        partes.insert(0, lindo(str(e.get('requiredContext', 'objeto')).lstrip('#')))
    return ', '.join(partes) or 'Condición especial'

padres = {}
for slug, s in especies.items():
    for e in s.get('evolutions', []):
        hijo = e.get('result', '').split()[0]
        if hijo and hijo != slug:
            padres.setdefault(hijo, (slug, requisito(e)))

def cadena(slug):
    raiz, visto = slug, set()
    while raiz in padres and raiz not in visto:
        visto.add(raiz); raiz = padres[raiz][0]
    pasos, cola, visto = [], [(raiz, None)], set()
    while cola:
        x, como = cola.pop(0)
        if x in visto or x not in especies:
            continue
        visto.add(x)
        pasos.append([x, especies[x]['name'], como])
        cola += [(e['result'].split()[0], requisito(e)) for e in especies[x].get('evolutions', []) if e.get('result')]
    return pasos

def bioma(b):
    n = b.split(':')[-1].replace('is_', '')
    return BIOMAS.get(n, lindo(n))

def aparicion(slug):
    filas = []
    for s in spawns.get(slug, [])[:6]:
        c = s.get('condition', {})
        donde = ', '.join(dict.fromkeys(bioma(b) for b in c.get('biomes', []))) or 'Varios'
        fila = [donde, '%s · niveles %s' % (RAREZA.get(s.get('bucket'), s.get('bucket', '')), s.get('level', '?'))]
        if fila not in filas:
            filas.append(fila)
    return filas

def movimientos(lista):
    mv = dict(nivel=[], mt=[], huevo=[], tutor=[])
    for m in lista:
        k, _, n = m.partition(':')
        nombre = texto('cobblemon.move.' + n, lindo(n))
        if k.isdigit(): mv['nivel'].append([int(k), nombre])
        elif k == 'tm': mv['mt'].append(nombre)
        elif k in ('egg', 'tutor'): mv['huevo' if k == 'egg' else 'tutor'].append(nombre)
    mv['nivel'].sort(key=lambda x: x[0])
    return mv

def ficha(slug, s):
    n = s['nationalPokedexNumber']
    gen = next((int(l[3:]) for l in s.get('labels', []) if re.fullmatch(r'gen\d', l)), None)
    if not gen:
        gen = 1 + sum(n > x for x in (151, 251, 386, 493, 649, 721, 809, 905))
    tipos = [TIPOS.get(t, t) for t in (s.get('primaryType'), s.get('secondaryType')) if t]
    st = s.get('baseStats', {})
    claves = ['hp', 'attack', 'defence', 'special_attack', 'special_defence', 'speed']
    nombres = ['Vida', 'Ataque', 'Defensa', 'At. especial', 'Def. especial', 'Velocidad']
    ev = ', '.join('+%d %s' % (s.get('evYield', {}).get(k, 0), t) for k, t in zip(claves, nombres) if s.get('evYield', {}).get(k))
    hab = [a for a in s.get('abilities', [])]
    nom_hab = lambda a: texto('cobblemon.ability.' + a.replace('h:', '').replace('_', ''), lindo(a.replace('h:', '')))
    datos = [['Habilidad', ', '.join(nom_hab(a) for a in hab if not a.startswith('h:')) or '-'],
             ['Habilidad oculta', ', '.join(nom_hab(a) for a in hab if a.startswith('h:')) or '-'],
             ['Grupos huevo', ', '.join(HUEVO.get(g, lindo(g)) for g in s.get('eggGroups', [])) or '-']]
    macho = s.get('maleRatio', -1)
    datos += [['Macho / hembra', 'Sin género' if macho < 0 else '%s%% / %s%%' % (round(macho * 100, 1), round(100 - macho * 100, 1))],
              ['Amistad inicial', s.get('baseFriendship', 50)], ['Ciclos de huevo', s.get('eggCycles', '-')],
              ['Crecimiento', CRECE.get(s.get('experienceGroup'), '-')], ['Experiencia base', s.get('baseExperienceYield', '-')]]
    drops = []
    for d in s.get('drops', {}).get('entries', []):
        item = d.get('item', '')
        ns, _, nom = item.partition(':')
        drops.append([texto('item.%s.%s' % (ns, nom), lindo(item)),
                      d['quantityRange'].replace('-', ' a ') if 'quantityRange' in d else '%g%%' % d.get('percentage', 100)])
    desc = s.get('pokedex') or []
    return {'numero': n, 'slug': slug, 'nombre': s['name'], 'gen': gen, 'etiquetas': ['Generación ' + ROMANOS[gen]],
            'tipos': tipos, 'descripcion': texto(desc[0], '') if desc else '',
            'altura': s.get('height', 0) / 10, 'peso': s.get('weight', 0) / 10, 'captura': s.get('catchRate', 0),
            'stats': [st.get(k, 0) for k in claves], 'ev': ev, 'datos': datos, 'evolucion': cadena(slug),
            'aparicion': aparicion(slug), 'drops': drops, 'movimientos': movimientos(s.get('moves', []))}

shutil.rmtree(OUT, ignore_errors=True)
for d in ('p', 't', 'mini'):
    os.makedirs(os.path.join(OUT, d))

lista, sin_modelo = [], []
for slug, s in sorted(especies.items(), key=lambda x: x[1].get('nationalPokedexNumber', 9999)):
    if 'nationalPokedexNumber' not in s:
        continue
    try:
        comun, shiny = aspecto(slug)
        nombre_modelo = str(comun.get('model', '')).split(':')[-1]
        archivo = modelos.get(nombre_modelo) or modelos.get(nombre_modelo + '.json')
        d = ficha(slug, s)
        d['modelo'] = None
        if archivo and pintar(comun, f'{OUT}/t/{slug}.png'):
            d['modelo'] = leer(archivo)
            d['shiny'] = pintar(shiny, f'{OUT}/t/{slug}_shiny.png')
            d['animaciones'] = animaciones.get(slug, {})
        else:
            sin_modelo.append(slug)
        with open(f'{OUT}/p/{slug}.json', 'w', encoding='utf-8') as h:
            json.dump(d, h, ensure_ascii=False, separators=(',', ':'))
        lista.append({'n': d['numero'], 'id': slug, 'nombre': d['nombre'], 'gen': d['gen'], 'tipos': d['tipos'], 'm': bool(d['modelo'])})
    except Exception as err:
        print('salteado', slug, repr(err))

with open(f'{OUT}/lista.json', 'w', encoding='utf-8') as h:
    json.dump(lista, h, ensure_ascii=False, separators=(',', ':'))
lic = glob.glob(B + '/models/*/license')
if lic:
    shutil.copy(lic[0], f'{OUT}/LICENCIA-modelos.txt')
print(len(lista), 'pokemones,', len(lista) - len(sin_modelo), 'con modelo')
