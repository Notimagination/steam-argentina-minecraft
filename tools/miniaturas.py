# saca la foto de cada pokemon pa la grilla, con el mismo visor de la pagina
# uso: python miniaturas.py <raiz del repo>
import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = os.path.abspath(sys.argv[1])
DEX = os.path.join(RAIZ, 'assets/pokedex')

class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

servidor = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(Callado, directory=RAIZ))
threading.Thread(target=servidor.serve_forever, daemon=True).start()

lista = [p for p in json.load(open(f'{DEX}/lista.json', encoding='utf-8')) if p['m']]
fallos = []

with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None,
                                   args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pagina = navegador.new_page()
    local = os.environ.get('THREE_LOCAL')   # solo pa probar sin internet
    if local:
        pagina.route('**/cdn.jsdelivr.net/**', lambda r: r.fulfill(
            path=os.path.join(local, r.request.url.split('/')[-1].replace('.min', '')),
            content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'}))
    pagina.goto('http://127.0.0.1:8765/pokedex.html?foto=1')
    pagina.wait_for_function('!!window.miniatura')
    for i, p in enumerate(lista):
        try:
            url = pagina.evaluate('''async id => {
                const d = await (await fetch('assets/pokedex/p/' + id + '.json')).json();
                return window.miniatura(d, 'assets/pokedex/t/');
            }''', p['id'])
            with open(f"{DEX}/mini/{p['id']}.webp", 'wb') as f:
                f.write(base64.b64decode(url.split(',', 1)[1]))
        except Exception as err:
            fallos.append((p['id'], str(err).split('\n')[0][:150]))
        if i % 100 == 99:
            print(i + 1, 'de', len(lista), flush=True)
    navegador.close()

print('fotos:', len(lista) - len(fallos), 'fallaron:', fallos[:15])
if len(fallos) > len(lista) / 4:
    sys.exit('fallaron demasiadas')
