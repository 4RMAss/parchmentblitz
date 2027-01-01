"""Consulta Google Play con la llave guardada en el secreto PLAY_KEY.

Usa solo la biblioteca estándar y openssl, para no instalar nada de terceros
donde está la llave. Los resultados salen como avisos de la ejecución.
"""
import base64
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

APP = 'com.parchmentblitz.app'
API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + APP
TOKEN_URL = 'https://oauth2.googleapis.com/token'


def say(text, kind='notice'):
    text = str(text).replace('%', '%25').replace('\r', '').replace('\n', '%0A')
    print(f'::{kind} title=Google Play::{text}')


def stop(text):
    say(text, 'error')
    sys.exit(1)


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=')


def call(url, token=None, data=None, method=None):
    headers = {'Authorization': 'Bearer ' + token} if token else {}
    if isinstance(data, dict):
        data = json.dumps(data).encode()
        headers['Content-Type'] = 'application/json'
    elif isinstance(data, bytes) and token:
        headers['Content-Type'] = 'application/octet-stream'
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            return json.loads(response.read() or b'{}')
    except urllib.error.HTTPError as error:
        try:
            detail = json.loads(error.read())
        except ValueError:
            detail = {}
        info = detail.get('error')
        message = info.get('message') if isinstance(info, dict) else detail.get('error_description') or info
        stop(f'{error.code} en {urllib.parse.urlparse(url).path}: {message}')


def sign_in():
    raw = os.environ.get('PLAY_KEY', '').strip()
    if not raw:
        stop('Falta el secreto PLAY_KEY en el repositorio.')
    try:
        key = json.loads(raw)
        email, private = key['client_email'], key['private_key']
    except (ValueError, KeyError, TypeError):
        stop('PLAY_KEY no es el archivo JSON completo de la llave.')
    now = int(time.time())
    claims = {'iss': email, 'scope': 'https://www.googleapis.com/auth/androidpublisher',
              'aud': TOKEN_URL, 'iat': now, 'exp': now + 900}
    unsigned = b'.'.join(b64(json.dumps(part).encode()) for part in ({'alg': 'RS256', 'typ': 'JWT'}, claims))
    with tempfile.NamedTemporaryFile() as pem:  # 0600 y se borra al salir
        pem.write(private.encode())
        pem.flush()
        signature = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', pem.name],
                                   input=unsigned, capture_output=True, check=True).stdout
    form = {'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion': (unsigned + b'.' + b64(signature)).decode()}
    token = call(TOKEN_URL, data=urllib.parse.urlencode(form).encode())['access_token']
    print('::add-mask::' + token)
    return token


def check(token):
    """Solo lee: versiones de cada prueba y precio en Perú de cada paquete."""
    edit = call(API + '/edits', token, {}, 'POST')['id']  # borrador que se descarta
    tracks = call(f'{API}/edits/{edit}/tracks', token).get('tracks', [])
    listings = call(f'{API}/edits/{edit}/listings', token).get('listings', [])
    images = {f"{page['language']} {kind}": len(call(f"{API}/edits/{edit}/listings/{page['language']}/{kind}", token).get('images', []))
              for page in listings for kind in ('icon', 'featureGraphic', 'phoneScreenshots')}
    places = call(f'{API}/edits/{edit}/countryAvailability/alpha', token)
    call(f'{API}/edits/{edit}', token, method='DELETE')
    for page in listings:
        say(f"Ficha {page['language']}\n{page.get('title')}\n{page.get('shortDescription')}\n{page.get('fullDescription')}")
    say('Imágenes ' + json.dumps(images))
    say('Versiones\n' + '\n'.join(
        f"{track['track']}: {release.get('name')} {release.get('versionCodes')} {release.get('status')}"
        for track in tracks for release in track.get('releases', [])))
    codes = sorted(place['countryCode'] for place in places.get('countries', []))
    say(f"Países de alpha: {len(codes)} · Cuba {'sí' if 'CU' in codes else 'no'} · resto del mundo {places.get('restOfWorld')} · como producción {places.get('syncWithProduction')}\n" + ' '.join(codes))
    lines = []
    for product in call(API + '/oneTimeProducts', token).get('oneTimeProducts', []):
        name = (product.get('listings') or [{}])[0].get('title')
        for option in product.get('purchaseOptions', []):
            price = next((c.get('price') for c in option.get('regionalPricingAndAvailabilityConfigs', [])
                          if c.get('regionCode') == 'PE'), None) or {}
            amount = int(price.get('units', 0)) + price.get('nanos', 0) / 1e9
            lines.append(f"{product['productId']} · {name} · {price.get('currencyCode')} {amount:.2f} · {option.get('state')}")
    say('Paquetes\n' + ('\n'.join(lines) or 'ninguno'))


def publish_listings(token):
    """Publica los textos de ficha/<idioma>.txt: título, descripción breve y completa."""
    edit = f"{API}/edits/{call(API + '/edits', token, {}, 'POST')['id']}"
    for name in sorted(os.listdir('ficha')):
        language = name.removesuffix('.txt')
        with open('ficha/' + name, encoding='utf-8') as file:
            title, short, full = file.read().strip().split('\n', 2)
        if len(title) > 30 or len(short) > 80 or len(full) > 4000:
            stop(f'{language}: un texto es demasiado largo.')
        call(f'{edit}/listings/{language}', token,
             {'language': language, 'title': title, 'shortDescription': short, 'fullDescription': full}, 'PUT')
    call(edit + ':validate', token, {}, 'POST')
    call(edit + ':commit', token, {}, 'POST')
    say('Ficha enviada')


def publish_release(token, track):
    """Sube app.aab y la lanza en una prueba (nunca en producción), con las notas de notas/<idioma>.txt."""
    if track == 'production':
        stop('Producción solo la lanza el dueño.')
    with open('app.aab', 'rb') as file:
        app = file.read()
    edit = call(API + '/edits', token, {}, 'POST')['id']
    old = call(f'{API}/edits/{edit}/tracks/{track}', token)
    used = [int(code) for release in old.get('releases', []) for code in release.get('versionCodes', [])]
    upload = API.replace('/androidpublisher/', '/upload/androidpublisher/', 1)
    bundle = call(f'{upload}/edits/{edit}/bundles?uploadType=media', token, app, 'POST')
    if bundle.get('sha256') != hashlib.sha256(app).hexdigest() or int(bundle['versionCode']) <= max(used, default=0):
        stop(f'La app subida no es la esperada: {bundle}')
    notes = []
    for name in sorted(os.listdir('notas')):
        with open('notas/' + name, encoding='utf-8') as file:
            notes.append({'language': name.removesuffix('.txt'), 'text': file.read().strip()})
    call(f'{API}/edits/{edit}/tracks/{track}', token,
         {'track': track, 'releases': [{'versionCodes': [str(bundle['versionCode'])], 'status': 'completed', 'releaseNotes': notes}]}, 'PUT')
    call(f'{API}/edits/{edit}:validate', token, {}, 'POST')
    call(f'{API}/edits/{edit}:commit', token, {}, 'POST')
    say(f"Versión {bundle['versionCode']} enviada a {track}")


def publish_safety(token):
    """Envía datos.csv, la declaración completa de «Seguridad de los datos» (sustituye a la anterior)."""
    with open('datos.csv', encoding='utf-8', newline='') as file:
        call(API + '/dataSafety', token, {'safetyLabels': file.read()}, 'POST')
    say('Seguridad de los datos enviada')


if __name__ == '__main__':
    # El archivo «orden» dice qué hacer; sin orden conocida, solo consulta
    with open('orden', encoding='utf-8') as file:
        order = file.read().strip()
    access = sign_in()
    if order == 'ficha':
        publish_listings(access)
    if order == 'version':
        publish_release(access, 'alpha')
    if order == 'datos':
        publish_safety(access)
    check(access)
